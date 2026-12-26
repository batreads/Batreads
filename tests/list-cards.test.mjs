import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogCovers, catalogDescription, catalogHref, catalogLabel, catalogTitle } from "../lib/list-catalog.ts";
import { mapSeoPage, storiesForSeoPage } from "../lib/notion/seo.ts";

const text = (plain_text) => ({ type: "rich_text", rich_text: [{ plain_text }] });
const relation = (...ids) => ({ type: "relation", relation: ids.map(id => ({ id })) });
const page = (extra = {}) => mapSeoPage({
  object: "page", id: "list", properties: {
    "Título": { type: "title", title: [{ plain_text: "Libros parecidos a Mi libro: más lecturas" }] },
    "Slug": text("mi-lista"),
    "H1": text("Título de detalle"),
    "Resumen / entradilla": text("Resumen original"),
    "Meta description": text("Descripción SEO"),
    ...extra,
  },
});

test("card fields are separate from detail and SEO, preserving Notion links and spaces", () => {
  const entry = page({
    "Título card": text("  Mi título corto  "),
    "Descripción card": { type: "rich_text", rich_text: [
      { plain_text: "Si leíste " },
      { plain_text: "Uno", href: "https://www.batreads.com/historias/uno", annotations: { italic: true } },
      { plain_text: " y " },
      { text: { content: "Dos", link: { url: "/historias/dos" } }, annotations: { bold: true } },
    ] },
  });
  assert.equal(catalogTitle(entry, "similar"), "Mi título corto");
  assert.equal(catalogTitle(entry, "themes"), "Mi título corto");
  assert.equal(catalogDescription(entry), entry.cardDescription);
  assert.equal(entry.cardDescription.map(part => part.text).join(""), "Si leíste Uno y Dos");
  assert.deepEqual(entry.cardDescription.map(part => part.href),
    [null, "https://www.batreads.com/historias/uno", null, "/historias/dos"]);
  assert.ok(entry.cardDescription[1].italic && entry.cardDescription[3].bold);
  assert.equal(entry.heading, "Título de detalle");
  assert.equal(entry.summary, "Resumen original");
  assert.equal(entry.description, "Descripción SEO");
});

test("blank descriptions use the summary, then the SEO description, without empty placeholders", () => {
  assert.equal(catalogDescription(page()), "Resumen original");
  const blank = { "Descripción card": text("   "), "Resumen / entradilla": text("") };
  assert.equal(catalogDescription(page(blank)), "Descripción SEO");
  assert.equal(catalogDescription(page({ ...blank, "Meta description": text("") })), "");
});

test("lists without overrides retain the automatic titles and covers", () => {
  const entry = page({ "Título card": text("  "), "Libro principal": relation("b") });
  const books = ["a", "b", "c", "d"].map(id => ({ id, coverUrl: id }));
  const byId = new Map(books.map(b => [b.id, b]));
  assert.equal(catalogTitle(entry, "similar"), "Mi libro");
  assert.equal(catalogTitle(entry, "themes"), "Título de detalle");
  assert.deepEqual(entry.cardDescription, []);
  assert.deepEqual(catalogCovers(entry, "similar", books, byId), [books[1]]);
  assert.deepEqual(catalogCovers(entry, "themes", books, byId), books.slice(0, 3));
  assert.deepEqual(catalogCovers({ ...entry, cardCoverIds: ["draft"] }, "similar", books, byId), [books[1]]);
});

test("custom covers respect publication, order and limit without changing membership or counts", () => {
  const entry = page({
    "Historias relacionadas": relation("a", "b"),
    "Portadas card": relation("draft", "d", "no-cover", "a", "c", "b"),
    "Etiqueta card": text("Otro texto"),
  });
  const books = ["a", "b", "c", "d", "no-cover"].map(id => ({ id, coverUrl: id === "no-cover" ? null : id }));
  const selected = storiesForSeoPage(entry, books);
  assert.deepEqual(selected.map(b => b.id), ["a", "b"]);
  const covers = catalogCovers(entry, "themes", selected, new Map(books.map(b => [b.id, b])));
  assert.deepEqual(covers.map(b => b.id), ["d", "a", "c"]);
  assert.equal(catalogLabel(entry, "themes", selected.length), "2 libros");
  assert.equal(catalogLabel(entry, "themes", 1), "1 libro");
  assert.equal(catalogLabel({ ...entry, topic: "Premios" }, "picks", 5), "Otro texto");
  assert.equal(catalogLabel({ ...entry, pageType: "RankingLanding" }, "picks", 5), "Otro texto");
  assert.equal(catalogLabel(page(), "similar", 4), "");
});

test("card links only navigate to published Batreads destinations", () => {
  const published = new Set(["/historias/uno", "/autoras/ana", "/sagas/dos", "/listas/mi-lista"]);
  for (const path of published) {
    assert.equal(catalogHref(path, published), path);
    assert.equal(catalogHref("https://www.batreads.com" + path + "/", published), path);
    assert.equal(catalogHref("https://batreads.com" + path + "#resena", published), path + "#resena");
  }
  for (const url of [null, "https://", "javascript:alert(1)", "//example.org/historias/uno",
    "https://www.batreads.com.example.org/historias/uno", "/historias/borrador", "https://app.notion.com/p/123"]) {
    assert.equal(catalogHref(url, published), null);
  }
});
