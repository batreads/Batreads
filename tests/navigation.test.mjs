import test from "node:test";
import assert from "node:assert/strict";
import { trackNavigation, rememberFilter } from "../app/_components/navigation-tracking.ts";

test("navigation only while enabled, including nested clicks and zero results", () => {
  const values = new Map(), events = [];
  globalThis.sessionStorage = {
    getItem: key => values.get(key), setItem: (key,v) => values.set(key,v), removeItem: key => values.delete(key),
  };
  globalThis.location = { origin: "https://www.batreads.com", pathname: "/historias", search: "?dark=3" };
  globalThis.document = Object.assign(new EventTarget(), {
    querySelector: () => ({ dataset: { catalogTotal: "0" } }),
  });
  globalThis.Element = class {};
  const send = (_,name,data) => events.push({ name, data });
  const href = "/historias?dark=3";
  rememberFilter(href, "dark");
  assert.equal(values.size, 0);
  const stop = trackNavigation(send);
  function click(selector, pathname = "/historias/uno", extra = {}) {
    const link = { origin: location.origin, pathname, hash: "", matches: s => selector === s,
      closest: s => s.includes(selector) || s.includes(".list-detail-page"), ...extra };
    const e = new Event("click");
    Object.defineProperty(e, "target", { value: Object.assign(new Element(), { closest: () => link }) });
    document.dispatchEvent(e);
  }
  click("[data-related-books]");
  click("table");
  click(".author-index-dialog", "/listas/uno");
  click(".home-mood-card", "/historias", { href: location.origin + "/historias?mood=oscuro", dataset: { moodTotal: "12" } });
  click("table", "/historias/dos", { origin: "https://example.org" });
  assert.deepEqual(events.map(e=>e.name), ["open_story","click_related_story","click_list_table","open_story","click_list_index","select_mood"]);
  assert.equal(events.at(-1).data.result_count, 12);
  assert.equal(events[0].data.story_slug, "uno");
  rememberFilter(href, "dark");
  const next = trackNavigation(send);
  assert.equal(events.at(-1).name, "apply_filter");
  assert.equal(events.at(-1).data.result_count, 0);
  assert.equal(values.size, 0);
  next(); stop();
  click("table");
  assert.equal(events.length, 7);
});
