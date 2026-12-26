import assert from "node:assert/strict";
import { test } from "node:test";
import { groupLists, relatedLists } from "../lib/list-catalog.ts";

const page = (id, topic, extra = {}) => ({
  id, path: `/listas/${id}`, section: "listas", topic, pageType: "GuideLanding",
  createdAt: "2026-01-01", filter1: { field: "" }, filter2: { field: "" }, ...extra,
});

test("groups tropes and subgenres together, preserving every list exactly once", () => {
  const pages = [
    page("mafia", "Subgénero de Dark Romance"),
    page("premios", "Premios"),
    page("romance", "Trope de Dark Romance", { createdAt: "2026-02-01" }),
    page("losers", "Libros parecidos", { pageType: "BooksLikeLanding" }),
    page("other", "Trope de Dark Romance", { section: "otra" }),
  ];
  const groups = groupLists(pages);
  assert.deepEqual(groups.map((group) => group.label), ["Tropes y subgéneros", "Libros parecidos", "Selecciones"]);
  assert.deepEqual(groups.map((group) => group.pages.map((item) => item.id)),
    [["romance", "mafia"], ["losers"], ["premios"]]);
  assert.equal(pages[0].id, "mafia");
});

test("accepts new Notion lists without manual entries and skips empty groups", () => {
  const groups = groupLists([
    page("new", "", { filter2: { field: "Tropes" } }),
    page("dynamic", "", { filter1: { field: "Subgénero" } }),
    page("ranking", "Ranking de libros", { filter1: { field: "Tropes" } }),
    page("unknown", ""),
  ]);
  assert.deepEqual(groups.map(({ id, pages }) => [id, pages.length]), [["themes", 2], ["picks", 2]]);
  assert.deepEqual(groupLists([]), []);
  assert.equal(groupLists([page("book", "", { pageType: "BooksLikeLanding" })])[0].id, "similar");
});

test("suggests one list from each other category, prioritizing shared stories", () => {
  const current = [{ category: "themes", storyIds: ["1"] }, { category: "themes", storyIds: ["2"] }];
  const others = [
    { category: "picks", storyIds: [] },
    { category: "similar", storyIds: ["1"] },
    { category: "similar", storyIds: ["1", "2"] },
  ];
  assert.deepEqual(relatedLists(current, [...current, ...others]), [others[2], others[0]]);
  assert.deepEqual(relatedLists([], others), []);
  assert.deepEqual(relatedLists(current, current), []);
});
