import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isNewsletterPage, isNewsletterPaused, newsletterDelay, newsletterPauseUntil, pauseKey,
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
  assert.equal(newsletterDelay(false), 30_000);
  assert.equal(newsletterDelay(true), 15_000);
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
