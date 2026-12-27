import assert from "node:assert/strict";
import { test } from "node:test";
import { booksForCard, filterSagas, sagaFilters, sagaPagePath, sagasPerPage, sagaSuggestions } from "../lib/saga-catalog.ts";
import { catalogBooks, sagaCatalog } from "../app/sagas/catalog-data.ts";

const saga = {
  slug: "legado", name: "Legado de Dioses", original: "Legacy of Gods",
  authors: [{ name: "Rina Kent", slug: "rina-kent" }],
  books: [
    { title: "God of Malice", position: 1, slug: "malice" },
    { title: "God of Pain", position: 2, slug: "pain" },
  ],
  count: 6, status: "Completa", order: "Recomendado", standalone: true, listPath: "/listas/gods",
};
const next = { ...saga, slug: "villanos", name: "Villanos", original: "", count: 3, books: [], status: "En curso" };
const first = {
  ...saga, slug: "arpias", name: "Arpías", original: "", count: 4, order: "Obligatorio", standalone: false,
  books: [{ title: "Ayer", position: 1, slug: "ayer" }, { title: "Mañana", position: 3, slug: null }],
  authors: [{ name: "Jess GR", slug: "jess" }, { name: "Noelia Frutos", slug: "noelia" }],
};
const all = [first, saga, next];
const search = (params) => filterSagas(all, sagaFilters(params));
const slugs = (params) => search(params).map(({ saga }) => saga.slug);

test("searches all authors, original names and every book, ignoring accents and case", () => {
  assert.deepEqual(slugs({ q: " ARPIAS " }), ["arpias"]);
  assert.deepEqual(slugs({ q: "noelia" }), ["arpias"]);
  assert.deepEqual(slugs({ q: "LEGACY" }), ["legado"]);
  assert.deepEqual(slugs({ q: "Rina Kent" }), ["legado", "villanos"]);
  assert.deepEqual(search({ q: "God of pain" })[0].book, saga.books[1]);
  assert.deepEqual(search({ q: "Rina Kent God of Pain" })[0].book, saga.books[1]);
  assert.deepEqual(search({ q: "Malice Pain" }), []);
  assert.equal(search({ q: "manana" })[0].book.slug, null);
  assert.deepEqual(search({ q: "sin coincidencias" }), []);
});

test("release notes are not titles and do not produce false search results", () => {
  const books = catalogBooks({ bookCount: 2, bookTitles: [
    "Hunt the Villain · Anunciado en español", "Hunting Season. Publicación prevista para marzo",
  ] }, []);
  assert.deepEqual(books.map((book) => book.title), ["Hunt the Villain", "Hunting Season"]);
  assert.deepEqual(filterSagas([{ ...saga, books }], sagaFilters({ q: "marzo" })), []);
});

test("combines status and reading filters and sorts without changing the catalog", () => {
  assert.deepEqual(slugs({ lectura: "auto", estado: "En curso" }), ["villanos"]);
  assert.deepEqual(slugs({ lectura: "Recomendado", estado: "Completa" }), ["legado"]);
  assert.deepEqual(slugs({ lectura: "Obligatorio" }), ["arpias"]);
  assert.deepEqual(slugs({ orden: "many" }), ["legado", "arpias", "villanos"]);
  assert.deepEqual(slugs({ orden: "few" }), ["villanos", "arpias", "legado"]);
  assert.deepEqual(slugs({ orden: "za" }), ["villanos", "legado", "arpias"]);
  assert.deepEqual(slugs({}), ["arpias", "legado", "villanos"]);
});

test("serializes page and filters consistently and rejects repeated or unknown values", () => {
  assert.equal(sagasPerPage, 10);
  assert.equal(sagaPagePath(1), "/sagas");
  assert.equal(sagaPagePath(2), "/sagas?page=2");
  const filters = sagaFilters({ q: "Ana & B", lectura: "auto", estado: "En curso", orden: "many" });
  const url = new URL(sagaPagePath(3, filters), "https://www.batreads.com");
  assert.equal(url.searchParams.get("page"), "3");
  assert.deepEqual(sagaFilters(Object.fromEntries(url.searchParams)), filters);
  assert.deepEqual(sagaFilters({ q: ["B"], estado: "?", lectura: "constructor", orden: "otro" }), sagaFilters({}));
});

test("recommendations follow the visible page, without repeats or unrelated links", () => {
  const lists = [{ path: "/listas/gods" }, { path: "/listas/otro" }];
  const { related, others } = sagaSuggestions([first, saga], all, lists);
  assert.deepEqual(related, [lists[0]]);
  assert.deepEqual(others, [{ name: "Rina Kent", saga: next }]);
  assert.deepEqual(sagaSuggestions(all, all, lists).others, []);
  assert.deepEqual(sagaSuggestions([], all, lists), { related: [], others: [] });
});

test("preserves prequels and gaps in the reading order without creating missing links", () => {
  const titles = ["Defy (0,5)", "Vicious", "Ruckus", "Scandalous", "Bane"];
  const books = catalogBooks({ bookCount: 4, bookTitles: titles }, [
    { id: "v", slug: "vicious", title: "Vicious", sagaNumber: 1 },
    { id: "d", slug: "defy", title: "Defy", sagaNumber: 0.5 },
  ]);
  assert.deepEqual(books.map(({ position, slug }) => [position, slug]),
    [[0.5, "defy"], [1, "vicious"], [2, null], [3, null], [4, null]]);
  const partial = catalogBooks({ bookCount: 3, bookTitles: [] }, [
    { id: "c", title: "Tres", slug: "tres", sagaNumber: 3 },
  ]);
  assert.equal(partial[0].position, 3);
});

test("links the prequel and first novel together without replacing a later search hit", () => {
  const books = [
    { title: "Defy", slug: "defy", position: 0.5 },
    { title: "Vicious", slug: "vicious", position: 1 },
    { title: "Ruckus", slug: "ruckus", position: 2 },
  ];
  const results = (q) => {
    const [{ book }] = filterSagas([{ ...saga, books }], sagaFilters({ q }));
    return booksForCard(books, book).map((b) => b.slug);
  };
  for (const q of ["", "Defy", "Vicious"]) assert.deepEqual(results(q), ["defy", "vicious"]);
  assert.deepEqual(results("Ruckus"), ["ruckus"]);
  assert.deepEqual(booksForCard(saga.books, saga.books[0]), [saga.books[0]]);
  assert.deepEqual(booksForCard([books[0], books[2]], books[0]), [books[0]]);
  assert.deepEqual(booksForCard([], undefined), []);
  const unlinked = { ...books[1], slug: null };
  assert.deepEqual(booksForCard([books[0], unlinked], books[0]), [books[0], unlinked]);
});

test("keeps the full Notion summary and displays a distinct original title only once", async () => {
  const series = { id: "s", slug: "s", name: "La telaraña del silencio (The Web of Silence)",
    bookCount: 0, bookTitles: [], storyIds: [], authorIds: [] };
  const entry = async (data) => (await sagaCatalog([{ ...series, ...data }], [], [], [])).items[0];
  const summary = "Primera frase.<br /> Segunda frase.\n" + "Tercera frase. ".repeat(20);
  const item = await entry({ summaryCards: summary, originalTitle: "The Web of Silence Duet" });
  assert.equal(item.name, "La telaraña del silencio");
  assert.equal(item.original, "The Web of Silence Duet");
  assert.equal(item.summary, summary.replace("<br />", "").replace("\n", " ").trim());
  assert.equal((await entry({ originalTitle: "" })).original, "The Web of Silence");
  const sameTitle = await entry({ name: "Dark Verse", originalTitle: " Dark verse ", summaryCards: " <br> " });
  assert.equal(sameTitle.original, "");
  assert.equal(sameTitle.summary, "");
  assert.equal((await entry({ name: "Arpías" })).original, "");
});

test("uses Notion card overrides, prefers a reference book, and excludes private page data", async () => {
  const series = { id: "s", slug: "s", name: "Serie", bookCount: 1, bookTitles: [], status: "Desconocido",
    storyIds: ["b"], authorIds: [], intro: "private" };
  const book = { id: "b", title: "Uno", slug: "uno", sagaId: "s", sagaNumber: 1, coverUrl: "/images/uno.webp", review: "private" };
  const list = { section: "listas", indexable: true, pageType: "BooksLikeLanding", path: "/listas/uno",
    mainStoryIds: ["b"], relatedStoryIds: [], sagaIds: [], cardTitle: "Uno", createdAt: "2026-01-01",
    cardDescription: [{ text: "Recomendaciones" }], cardCoverIds: [] };
  const { items, lists } = await sagaCatalog([series], [book], [], [
    { ...list, path: "/listas/tema", pageType: "CollectionLanding", topic: "Trope", sagaIds: ["s"] },
    { ...list, path: "/listas/oculta", indexable: false }, list,
  ]);
  assert.equal(items[0].status, "Sin confirmar");
  assert.equal(items[0].listPath, list.path);
  assert.equal(JSON.stringify(items).includes("private"), false);
  assert.deepEqual(lists, [{ path: list.path, title: "Libros parecidos a Uno", description: "Recomendaciones", cover: book.coverUrl }]);
});
