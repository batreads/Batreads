import { catalogCovers, catalogDescription, catalogTitle, groupLists } from "@/lib/list-catalog";
import { storiesForSeoPage, type Author, type Saga, type SeoPage, type Story } from "@/lib/notion";
import { getSagaCovers } from "@/lib/notion/stories";
import type { CatalogBook, CatalogList, CatalogSaga } from "@/lib/saga-catalog";
import { sagaReadingOrder } from "@/lib/saga-reading-order";

type CoverBook = Pick<Story, "id" | "sagaNumber" | "coverUrl">;

function bookCount(saga: Saga, stories: Story[]) {
  return Math.max(saga.bookCount ?? 0, saga.bookTitles.length, stories.length);
}

function coverImages(saga: Saga, stories: Story[], extra: CoverBook[]) {
  const sources = [...stories, ...extra]
    .sort((a, b) => (a.sagaNumber ?? Infinity) - (b.sagaNumber ?? Infinity))
    .flatMap((book) => book.coverUrl ? [book.coverUrl] : []);
  if (!sources.length && saga.coverUrl) sources.push(saga.coverUrl);
  return [...new Set(sources)].slice(0, 3);
}

export function catalogBooks(saga: Saga, stories: Story[]): CatalogBook[] {
  const slots = sagaReadingOrder(saga, stories.filter(({ sagaNumber }) => sagaNumber !== null));
  const books: CatalogBook[] = [];
  for (const { story, position, title } of slots) {
    if (!title) continue;
    // Notion also uses these lines for release dates and edition notes shown on the detail page.
    const shortTitle = story?.title ?? title.split(/ · |\. Publicación | \((?:anunciado|previsto)/i)[0].trim();
    const match = story ?? stories.find((book) => book.sagaNumber === null && book.title === shortTitle);
    books.push({ title: shortTitle, position, slug: match?.slug ?? null, original: match?.originalTitle });
  }
  for (const story of stories) {
    if (!books.some((book) => book.slug === story.slug)) {
      books.push({ title: story.title, slug: story.slug, original: story.originalTitle, position: null });
    }
  }
  return books;
}

function catalogAuthors(saga: Saga, stories: Story[], authors: Author[]) {
  const credits = authors.filter((author) => saga.authorIds.includes(author.id)
    || stories.some((book) => book.authorId === author.id));
  const names = new Set(credits.map((author) => author.name));
  const unlinked = new Set(stories.flatMap(({ authorName }) => authorName && !names.has(authorName) ? [authorName] : []));
  return [
    ...credits.map(({ slug, name }) => ({ slug, name })),
    ...Array.from(unlinked, (name) => ({ slug: null, name })),
  ];
}

function listCandidates(pages: SeoPage[], stories: Story[], authors: Author[], sagas: Saga[]) {
  const byId = new Map(stories.map((story) => [story.id, story]));
  return groupLists(pages.filter((page) => page.indexable)).flatMap(({ id: category, pages }) =>
    pages.map((page) => {
      const books = storiesForSeoPage(page, stories, authors, sagas);
      const title = catalogTitle(page, category);
      const description = catalogDescription(page);
      const card: CatalogList = {
        path: page.path,
        title: category === "similar" && !/^Libros parecidos a /i.test(title) ? "Libros parecidos a " + title : title,
        description: typeof description === "string" ? description : description.map((part) => part.text).join(""),
        cover: catalogCovers(page, category, books, byId)[0]?.coverUrl ?? null,
      };
      return { card, page, category, books };
    }));
}

// Prefer a list about the saga itself over one in which it is just a suggestion.
function bestList(saga: Saga, candidates: ReturnType<typeof listCandidates>) {
  let best: string | undefined;
  let score = 0;
  for (const { page, category, books } of candidates) {
    const reference = page.mainStoryIds.some((id) => saga.storyIds.includes(id));
    const direct = page.sagaIds.includes(saga.id);
    const included = books.some((book) => book.sagaId === saga.id);
    const rank = category === "similar" && reference ? 5
      : category === "themes" && (direct || included) ? 4
      : direct ? 3 : category === "picks" && included ? 2 : 0;
    if (rank > score) {
      score = rank;
      best = page.path;
    }
  }
  return best;
}

export async function sagaCatalog(sagas: Saga[], stories: Story[], authors: Author[], pages: SeoPage[]) {
  const candidates = listCandidates(pages, stories, authors, sagas);
  const entries = sagas.map((saga) => ({
    saga, books: stories.filter((story) => story.sagaId === saga.id),
  }));
  // Only request additional artwork for incomplete stacks. Never send unpublished records to the browser.
  const missing = entries.filter(({ saga, books }) =>
    books.filter((book) => book.coverUrl).length < Math.min(3, bookCount(saga, books)));
  const extra = await getSagaCovers(missing.map(({ saga }) => saga.id));
  const items: CatalogSaga[] = entries.map(({ saga, books }) => {
    const order = catalogBooks(saga, books);
    const alias = saga.name.match(/\s+\(([^()]+)\)$/);
    const name = alias ? saga.name.slice(0, alias.index) : saga.name;
    const original = saga.originalTitle?.trim() || alias?.[1]?.trim() || "";
    return {
      slug: saga.slug,
      name,
      original: original.localeCompare(name, "es", { sensitivity: "accent" }) === 0 ? "" : original,
      summary: (saga.summaryCards ?? "").replace(/<br\s*\/?>/gi, " ").replace(/\s+/g, " ").trim(),
      authors: catalogAuthors(saga, books, authors),
      count: Math.max(bookCount(saga, books), ...order.map((book) => book.position ?? 0)),
      status: saga.status === "Completa" || saga.status === "En curso" ? saga.status : "Sin confirmar",
      order: saga.readingOrder ?? "",
      standalone: saga.standalone === "Sí",
      covers: coverImages(saga, books, extra.filter((book) => book.sagaIds.includes(saga.id))),
      books: order,
      listPath: bestList(saga, candidates),
    };
  });
  const selected = new Set(items.map((item) => item.listPath));
  return { items, lists: candidates.map(({ card }) => card).filter(({ path }) => selected.has(path)) };
}
