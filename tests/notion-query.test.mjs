import assert from "node:assert/strict";
import { test } from "node:test";
import { queryPages } from "../lib/notion/query.ts";
import { getStories, getStoryBySlug } from "../lib/notion/stories.ts";

process.env.NOTION_TOKEN = "test-token";
process.env.NOTION_HISTORIAS_DATA_SOURCE_ID = "00000000-0000-0000-0000-000000000001";
process.env.NOTION_AUTORAS_DATA_SOURCE_ID = "00000000-0000-0000-0000-000000000002";
process.env.NOTION_SAGAS_DATA_SOURCE_ID = "00000000-0000-0000-0000-000000000003";

test("paginates stories in smaller batches without losing filters, order or records", async (t) => {
  const expected = Array.from({ length: 113 }, (_, i) => ({
    object: "page", id: String(i), properties: {},
  }));
  const filter = { property: "Estado ficha", select: { equals: "Publicada" } };
  const sorts = [{ property: "Fecha publicación en Batreads", direction: "descending" }];
  const cursors = [];
  t.mock.method(globalThis, "fetch", async (_url, options) => {
    const body = JSON.parse(options.body);
    assert.equal(body.page_size, 50);
    assert.deepEqual(body.filter, filter);
    assert.deepEqual(body.sorts, sorts);
    cursors.push(body.start_cursor);
    const start = Number(body.start_cursor ?? 0);
    const end = start + body.page_size;
    return Response.json({
      object: "list", results: expected.slice(start, end), has_more: end < expected.length,
      next_cursor: end < expected.length ? String(end) : null,
    });
  });
  assert.deepEqual(await queryPages("HISTORIAS", filter, sorts), expected);
  assert.deepEqual(cursors, [undefined, "50", "100"]);
});

test("keeps the existing batch size for other sources", async (t) => {
  t.mock.method(globalThis, "fetch", async (_url, options) => {
    assert.deepEqual(JSON.parse(options.body), { page_size: 100 });
    return Response.json({ object: "list", results: [], has_more: false, next_cursor: null });
  });
  assert.deepEqual(await queryPages("AUTORAS"), []);
});

test("does not return a partial catalog when Notion omits a required cursor", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ object: "list", results: [], has_more: true, next_cursor: null }));
  await assert.rejects(queryPages("HISTORIAS"), /cursor de HISTORIAS/);
});

const page = (id, name, extra = {}) => ({ object: "page", id, properties: {
  "Título": { type: "title", title: [{ plain_text: name }] }, ...extra,
} });
const story = page("book", "Credence", {
  Slug: { type: "rich_text", rich_text: [{ plain_text: "credence-penelope-douglas" }] },
  "Publicación Batreads": { type: "select", select: { name: "Publicar" } },
  "Estado ficha": { type: "select", select: { name: "Publicada" } },
  Autora: { type: "relation", relation: [{ id: "b" }, { id: "a" }] },
  Saga: { type: "relation", relation: [{ id: "series" }] },
});

test("detail and catalog share cache keys, preserving slug aliases, coauthors and saga names", async (t) => {
  const requests = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    requests.push([url, options.body]);
    const results = url.includes(process.env.NOTION_HISTORIAS_DATA_SOURCE_ID) ? [story]
      : url.includes(process.env.NOTION_AUTORAS_DATA_SOURCE_ID) ? [page("a", "Ada"), page("b", "Bea")]
      : [page("series", "Saga")];
    return Response.json({ object: "list", results, has_more: false, next_cursor: null });
  });
  const [book] = await getStories();
  const detail = await getStoryBySlug("credence");
  assert.equal(book.slug, "credence");
  assert.equal(detail.id, book.id);
  assert.equal(detail.authorName, "Bea, Ada");
  assert.equal(detail.sagaName, "Saga");
  assert.deepEqual(requests.slice(3), requests.slice(0, 3));
});

test("detail ignores archived and unpublished records and detects duplicate published slugs", async (t) => {
  const results = [{ ...story, archived: true }, { ...story, in_trash: true },
    { ...story, properties: { ...story.properties, "Estado ficha": undefined } }];
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ object: "list", results, has_more: false, next_cursor: null }));
  assert.equal(await getStoryBySlug("credence"), null);
  results.push(story, { ...story, id: "duplicate" });
  await assert.rejects(getStoryBySlug("credence"), /Slug duplicado/);
});
