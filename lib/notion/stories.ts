import { cache } from "react";
import {
  filterValues,
  isPublishedStoryPage,
  mapNotionPageToStory,
  notionSlugForWebSlug,
} from "./mapper";
import { getNotionPageTitle, number, relationIds, select, tags, text, url, validSlug } from "./properties";
import { imageSource } from "./image-source";
import { queryPages } from "./query";
import type { Story } from "./types";

const publicationFilter = {
  and: [
    { property: "Publicación Batreads", select: { equals: "Publicar" } },
    { property: "Estado ficha", select: { equals: "Publicada" } },
  ],
};

export async function getSagaCovers(sagaIds: string[]) {
  if (!sagaIds.length) return [];
  const pages = await queryPages("HISTORIAS", {
    or: sagaIds.map((contains) => ({ property: "Saga", relation: { contains } })),
  });
  return pages.filter((page) => !page.archived && !page.in_trash && select(page, "Estado ficha") !== "Descartada")
    .map((page) => ({
      id: page.id,
      sagaIds: relationIds(page, "Saga"),
      sagaNumber: number(page, "N.º en saga"),
      title: text(page, "Título"),
      coverUrl: imageSource(url(page, "Portada URL")),
    }));
}

export async function getSagaBooks(sagaId: string) {
  const pages = await queryPages("HISTORIAS", { property: "Saga", relation: { contains: sagaId } });
  return pages.filter((page) => !page.archived && !page.in_trash && select(page, "Estado ficha") !== "Descartada")
    .map((page) => ({
      id: page.id,
      title: text(page, "Título"),
      sagaNumber: number(page, "N.º en saga"),
      coverUrl: imageSource(url(page, "Portada URL")),
      hook: text(page, "Hook"),
      subgenres: tags(page, "Subgénero"),
      tropes: tags(page, "Tropes"),
      amazonUrl: url(page, "Amazon URL"),
      authorId: relationIds(page, "Autora")[0] ?? null,
      filterValues: filterValues(page),
    }));
}

// Detail pages also render recommendations. Reuse the same cached query for both
// instead of requesting each slug and its saga separately during prerendering.
function publishedStoryPages() {
  return queryPages("HISTORIAS", publicationFilter, [
    { property: "Fecha publicación en Batreads", direction: "descending" },
  ]);
}

export const getStories = cache(async (): Promise<Story[]> => {
  const [pages, authors, sagas] = await Promise.all([
    publishedStoryPages(),
    queryPages("AUTORAS"),
    queryPages("SAGAS"),
  ]);
  const authorNames = new Map(authors.map((page) => [page.id, getNotionPageTitle(page)]));
  const sagaNames = new Map(sagas.map((page) => [page.id, getNotionPageTitle(page)]));

  return pages.filter(isPublishedStoryPage).map((page) => {
    const story = mapNotionPageToStory(page);
    story.authorName = story.authorId ? authorNames.get(story.authorId) ?? null : null;
    story.sagaName = story.sagaId ? sagaNames.get(story.sagaId) ?? null : null;
    return story;
  });
});

export async function getStoryBySlug(slug: string) {
  if (!validSlug(slug)) return null;

  const notionSlug = notionSlugForWebSlug(slug);
  const pages = (await publishedStoryPages()).filter((page) =>
    text(page, "Slug") === notionSlug && isPublishedStoryPage(page));

  if (pages.length === 0) return null;
  if (pages.length > 1) throw new Error(`Slug duplicado en Notion: ${notionSlug}`);

  const story = mapNotionPageToStory(pages[0]);

  const authorIds = relationIds(pages[0], "Autora");
  const [authorPages, sagaPages] = await Promise.all([
    authorIds.length ? queryPages("AUTORAS") : [],
    story.sagaId ? queryPages("SAGAS") : [],
  ]);
  const names = new Map(authorPages.map((page) => [page.id, getNotionPageTitle(page)]));
  const credits = authorIds.flatMap((id) => {
    const name = names.get(id);
    return name ? [{ id, name }] : [];
  });
  story.authorName = credits.map(({ name }) => name).join(", ") || null;
  const saga = sagaPages.find(({ id }) => id === story.sagaId);
  if (saga) story.sagaName = getNotionPageTitle(saga);
  return { ...story, credits };
}
