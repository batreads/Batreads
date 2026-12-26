import type { SeoPage, Story } from "./notion/types";
import { siteUrl } from "./site-url";

const categories = [
  { id: "themes", label: "Tropes y subgéneros", heading: "Tropes y subgéneros" },
  { id: "similar", label: "Libros parecidos", heading: "Libros parecidos a…" },
  { id: "picks", label: "Selecciones", heading: "Selecciones de Batreads" },
] as const;

export type ListCategory = typeof categories[number]["id"];

export function catalogTitle(page: SeoPage, category: ListCategory) {
  if (page.cardTitle) return page.cardTitle;
  return category === "similar"
    ? page.contentTitle.replace(/^Libros parecidos a /i, "").split(":")[0]
    : page.heading;
}

export function catalogDescription(page: SeoPage) {
  return page.cardDescription.some((part) => part.text.trim())
    ? page.cardDescription
    : page.summary || page.description;
}

export function catalogLabel(page: SeoPage, category: ListCategory, bookCount: number) {
  if (category === "similar" || page.topic === "Premios" || page.pageType === "RankingLanding" || !bookCount) {
    return page.cardLabel;
  }
  return `${bookCount} ${bookCount === 1 ? "libro" : "libros"}`;
}

export function catalogCovers(page: SeoPage, category: ListCategory, books: Story[], byId: Map<string, Story>) {
  const withCover = (book: Story | undefined): book is Story => Boolean(book?.coverUrl);
  const selected = page.cardCoverIds.map((id) => byId.get(id)).filter(withCover);
  if (selected.length) return selected.slice(0, 3);
  if (category === "similar") {
    const reference = page.mainStoryIds.map((id) => byId.get(id)).find(withCover);
    if (reference) return [reference];
  }
  return books.filter(withCover).slice(0, 3);
}

// Keep the words if the editor linked an unpublished or non-Batreads page.
export function catalogHref(href: string | null, published: ReadonlySet<string>) {
  if (!href) return null;
  try {
    const url = new URL(href, siteUrl);
    if (url.origin !== siteUrl.origin && url.origin !== "https://batreads.com") return null;
    const path = url.pathname.replace(/\/$/, "") || "/";
    return published.has(path) ? path + url.search + url.hash : null;
  } catch {
    return null;
  }
}

function categoryFor(page: SeoPage): ListCategory {
  if (page.pageType === "BooksLikeLanding" || page.topic === "Libros parecidos") return "similar";
  if (/^(trope|subgénero)s?\b/i.test(page.topic) || page.topic === "Dinámica entre personajes") return "themes";
  if (!page.topic && [page.filter1, page.filter2].some(({ field }) => field === "Tropes" || field === "Subgénero")) {
    return "themes";
  }
  return "picks";
}

export function groupLists(pages: SeoPage[]) {
  const grouped: Record<ListCategory, SeoPage[]> = { themes: [], similar: [], picks: [] };
  for (const page of pages) {
    if (page.section === "listas") grouped[categoryFor(page)].push(page);
  }
  return categories.map((category) => ({
    ...category,
    pages: grouped[category.id].sort((a, b) => b.createdAt.localeCompare(a.createdAt)
      || a.path.localeCompare(b.path, "es") || a.id.localeCompare(b.id)),
  })).filter((group) => group.pages.length > 0);
}

type ListSummary = { category: ListCategory; storyIds: string[] };

// Link to the closest list in each other category, keeping catalog order for ties.
export function relatedLists<T extends ListSummary>(current: T[], all: T[]): T[] {
  if (!current.length) return [];
  const books = new Set(current.flatMap((item) => item.storyIds));
  const ranked = all.filter((item) => item.category !== current[0].category)
    .map((item) => ({ item, shared: item.storyIds.filter((id) => books.has(id)).length }))
    .sort((a, b) => b.shared - a.shared);
  const best = new Map<ListCategory, T>();
  for (const { item } of ranked) {
    if (!best.has(item.category)) best.set(item.category, item);
  }
  return [...best.values()];
}
