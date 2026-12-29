import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isNewsletterPage, isNewsletterPaused, newsletterDelay, newsletterPauseUntil, pauseKey, latestEdition, newsletterHref, newsletterUrl,
} from "../lib/newsletter.ts";

test("offers the newsletter only on the homepage and editorial routes", () => {
  for (const path of ["/", "/historias", "/listas/mi-lista", "/autoras/rina-kent", "/sagas/losers"]) {
    assert.equal(isNewsletterPage(path), true, path);
  }
  for (const path of ["/politica-de-cookies", "/condiciones-y-aviso-legal", "/apoya", "/componentes", "/og-preview", "/historias-extra"]) {
    assert.equal(isNewsletterPage(path), false, path);
  }
});

test("shortens the wait on subsequent pages", () => {
  assert.equal(newsletterDelay(false, false), 25_000);
  assert.equal(newsletterDelay(false, true), 15_000);
  assert.equal(newsletterDelay(true, false), 10_000);
  assert.equal(newsletterDelay(true, true), 10_000);
});

test("pauses on dismissal or a visit to Substack and clears expired preferences", () => {
  const now = Date.UTC(2026, 11, 14);
  const values = new Map();
  const storage = {
    getItem: key => values.get(key) ?? null,
    removeItem: key => values.delete(key),
  };
  assert.equal(isNewsletterPaused(storage, now), false);
  for (const [action, days] of [["dismiss", 14], ["click", 90]]) {
    values.set(pauseKey, String(newsletterPauseUntil(action, now)));
    const end = now + days * 24 * 60 * 60 * 1000;
    assert.equal(isNewsletterPaused(storage, end - 1), true);
    assert.equal(isNewsletterPaused(storage, end), false);
    assert.equal(values.has(pauseKey), false);
  }
  values.set(pauseKey, "invalid");
  assert.equal(isNewsletterPaused(storage, now), false);
  assert.equal(values.has(pauseKey), false);
});

test("isolates each trial page, placement and action without changing other pages", () => {
  const links = new Set();
  for (const path of ["/historias/bellos-villanos-eva-ashwood", "/sagas/herederas-de-la-mafia"]) {
    for (const [placement, action] of [["footer", "read"], ["footer", "subscribe"], ["popup", "subscribe"]]) {
      const url = new URL(newsletterHref(path, placement, action), "https://www.batreads.com");
      assert.equal(url.searchParams.get("utm_content"), placement + "_" + action);
      assert.equal(url.pathname, action === "read" ? "/newsletter/ultima" : "/subscribe");
      links.add(url.search);
    }
  }
  assert.equal(links.size, 6);
  assert.equal(newsletterHref("/historias/a-oscuras", "footer", "subscribe"), newsletterUrl);
});

test("opens the newest Batreads edition with campaign attribution or falls back to the archive", () => {
  const feed = ["nueva", "anterior"].map(slug => `<item><link>https://batreads.substack.com/p/${slug}</link></item>`).join("");
  const post = latestEdition(feed, "herederas_mafia");
  assert.equal(post.pathname, "/p/nueva");
  assert.equal(post.searchParams.get("utm_campaign"), "herederas_mafia");
  assert.equal(post.searchParams.get("utm_content"), "footer_read");
  assert.equal(latestEdition("<item><link>https://example.com/p/x</link></item>", "invalid").href,
    "https://batreads.substack.com/archive");
});
