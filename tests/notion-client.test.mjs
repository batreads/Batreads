import assert from "node:assert/strict";
import { test } from "node:test";
import { notionRequest } from "../lib/notion/client.ts";

process.env.NOTION_TOKEN = "test-token";

test("retries Notion rate limits and returns the successful response", async (t) => {
  let attempts = 0;
  t.mock.method(globalThis, "fetch", async () => {
    attempts += 1;
    return attempts === 1
      ? new Response(null, { status: 429, headers: { "Retry-After": "0" } })
      : Response.json({ object: "list", results: [] });
  });
  assert.deepEqual(await notionRequest("/test"), { object: "list", results: [] });
  assert.equal(attempts, 2);
});

test("stops after four retries and reports persistent rate limits", async (t) => {
  const request = t.mock.method(globalThis, "fetch", async () => (
    new Response(null, { status: 429, headers: { "Retry-After": "0" } })
  ));
  await assert.rejects(notionRequest("/test"), /429/);
  assert.equal(request.mock.callCount(), 5);
});

test("reports other Notion errors without retrying", async (t) => {
  const request = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 401 }));
  await assert.rejects(notionRequest("/test"), /401/);
  assert.equal(request.mock.callCount(), 1);
});

test("isolates Notion cache entries by revalidation interval", async (t) => {
  const { workAsyncStorage } = await import("next/dist/server/app-render/work-async-storage.external.js");
  const request = t.mock.method(globalThis, "fetch", async () => Response.json({}));
  const store = t.mock.method(workAsyncStorage, "getStore");
  const keys = new Map();
  for (const [seconds, routes] of [
    [21600, ["/", "/sitemap.xml", "/historias/[slug]", "/listas/[slug]", "/autoras/listado/consulta", "/sagas"]],
    [86400, ["/apoya", "/politica-de-cookies", "/condiciones-y-aviso-legal"]],
    [3600, ["/listas/ultima", "/_not-found"]],
  ]) {
    for (const route of routes) {
      store.mock.mockImplementation(() => ({ route }));
      await notionRequest("/test");
      const options = request.mock.calls.at(-1).arguments[1];
      assert.equal(options.next.revalidate, seconds, route);
      const key = options.headers["X-Batreads-Cache"];
      if (keys.has(seconds)) assert.equal(key, keys.get(seconds), route);
      keys.set(seconds, key);
    }
  }
  assert.equal(new Set(keys.values()).size, 3);
});
