import type { CatalogQuery } from "./catalog-params";

export const sagasPerPage = 10;
export const statuses = ["Completa", "En curso", "Sin confirmar"];
export const readingTypes = {
  auto: "Autoconclusivos",
  Obligatorio: "Orden obligatorio",
  Recomendado: "Orden recomendado",
  Flexible: "Orden libre",
};
export const sorting = { az: "De la A a la Z", za: "De la Z a la A", few: "Menos libros", many: "Más libros" };

export type CatalogBook = { title: string; slug: string | null; position: number | null; original?: string };
export type CatalogSaga = {
  slug: string;
  name: string;
  original: string;
  summary: string;
  authors: { name: string; slug: string | null }[];
  covers: string[];
  status: string;
  order: string;
  standalone: boolean;
  count: number;
  books: CatalogBook[];
  listPath?: string;
};
export type CatalogList = { path: string; title: string; description: string; cover: string | null };

// Keep a search hit for a later volume, but present both starting points together.
export function booksForCard(books: CatalogBook[], match?: CatalogBook) {
  if (!match) return [];
  if (books[0]?.position === 0.5 && books[1]?.position === 1
      && (match.position === 0.5 || match.position === 1)) {
    return books.slice(0, 2);
  }
  return [match];
}

export function sagaFilters(query: CatalogQuery) {
  const { q, estado, lectura, orden } = query;
  return {
    q: typeof q === "string" ? q.slice(0, 120) : "",
    estado: typeof estado === "string" && statuses.includes(estado) ? estado : "",
    lectura: typeof lectura === "string" && Object.hasOwn(readingTypes, lectura) ? lectura : "",
    orden: typeof orden === "string" && Object.hasOwn(sorting, orden) ? orden : "az",
  };
}

export type SagaFilters = ReturnType<typeof sagaFilters>;

export function sagaPagePath(page: number, filters: SagaFilters = sagaFilters({})) {
  const params = new URLSearchParams();
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.estado) params.set("estado", filters.estado);
  if (filters.lectura) params.set("lectura", filters.lectura);
  if (filters.orden !== "az") params.set("orden", filters.orden);
  if (page > 1) params.set("page", String(page));
  return params.size ? "/sagas?" + params : "/sagas";
}

function normalize(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

// getSagas provides stable Spanish alphabetical order, including for ties.
export function filterSagas(sagas: CatalogSaga[], filters: SagaFilters) {
  const terms = normalize(filters.q).split(" ").filter(Boolean);
  const results = sagas.flatMap((saga) => {
    if (filters.estado && filters.estado !== saga.status) return [];
    if (filters.lectura && !(filters.lectura === "auto" ? saga.standalone : saga.order === filters.lectura)) return [];
    const header = normalize([saga.name, saga.original, saga.slug, ...saga.authors.map((author) => author.name)].join(" "));
    const titleTerms = terms.filter((term) => !header.includes(term));
    if (!titleTerms.length) return [{ saga, book: saga.books[0] }];
    const book = saga.books.find((item) => {
      const title = normalize(item.title + " " + (item.original ?? ""));
      return titleTerms.every((term) => title.includes(term));
    });
    return book ? [{ saga, book }] : [];
  });
  if (filters.orden === "za") results.reverse();
  if (filters.orden === "few") results.sort((a, b) => a.saga.count - b.saga.count);
  if (filters.orden === "many") results.sort((a, b) => b.saga.count - a.saga.count);
  return results;
}

export function sagaSuggestions(visible: CatalogSaga[], all: CatalogSaga[], lists: CatalogList[]) {
  const byPath = new Map(lists.map((entry) => [entry.path, entry]));
  const paths = new Set(visible.map((saga) => saga.listPath));
  const related = Array.from(paths).flatMap((path) => path ? byPath.get(path) ?? [] : []);
  const used = new Set(visible.map((saga) => saga.slug));
  const authors = new Map(visible.flatMap((saga) => saga.authors.map((author) => [author.slug, author.name])));
  const others = [];
  for (const [slug, name] of authors) {
    if (!slug) continue;
    const saga = all.find((item) => !used.has(item.slug) && item.authors.some((author) => author.slug === slug));
    if (!saga) continue;
    used.add(saga.slug);
    others.push({ saga, name });
    if (others.length === 3) break;
  }
  return { related, others };
}
