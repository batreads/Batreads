import { imageUrl, number, relationIds, select, text, validSlug } from "./properties";
import { queryPages } from "./query";
import { getStories } from "./stories";
import type { NotionPage, Saga } from "./types";
import { parseBookTitles } from "../saga-reading-order";
import { parseFaqs } from "../faqs";

const verifiedBookTitles: Record<string, string[]> = {
  "universidad-spine-ridge": ["Sick Boys", "Evil Boys", "Vile Boys", "Boys Who Hunt", "Boys Who Taint", "Boys Who Crave"],
};

export function mapSaga(page: NotionPage, storiesBySaga: Map<string, string[]>): Saga {
  const name = text(page, "Nombre");
  const slug = text(page, "Slug");
  if (!name || !validSlug(slug)) throw new Error(`Saga ${page.id} sin nombre o slug válido.`);
  const configuredTitles = parseBookTitles(text(page, "Títulos en orden"));
  const verifiedTitles = verifiedBookTitles[slug] ?? [];
  // Complete an existing verified sequence only when Notion contains its matching prefix.
  const bookTitles = configuredTitles.every((title, index) => title === verifiedTitles[index])
    ? verifiedTitles : configuredTitles;
  return {
    id: page.id,
    slug,
    name,
    h1: text(page, "H1"),
    summaryCards: text(page, "Resumen cards"),
    updatedAt: page.last_edited_time ?? null,
    description: text(page, "Descripción"),
    intro: text(page, "SEO intro"),
    authorIds: relationIds(page, "Autora"),
    storyIds: storiesBySaga.get(page.id) ?? [],
    readingOrder: select(page, "Orden de lectura"),
    originalTitle: text(page, "Título original"),
    sagaType: select(page, "Tipo de saga"),
    status: select(page, "Estado saga"),
    bookCount: number(page, "N.º libros"),
    bookTitles,
    spanishAvailability: select(page, "Disponible en español"),
    kindleUnlimited: select(page, "Kindle Unlimited"),
    standalone: select(page, "¿Autoconclusivos?"),
    bookRelationship: select(page, "Relación entre libros"),
    whyReadInOrder: text(page, "Por qué leer en orden"),
    faqs: parseFaqs(text(page, "Preguntas frecuentes")),
    coverUrl: imageUrl(page, "Portada"),
    seoTitle: text(page, "SEO title").replace(/\\+\|/g, "|"),
    metaDescription: text(page, "Meta description"),
  };
}

export async function getSagas(storiesPromise = getStories()): Promise<Saga[]> {
  const [pages, stories] = await Promise.all([queryPages("SAGAS"), storiesPromise]);
  const storiesBySaga = new Map<string, string[]>();
  for (const story of stories) {
    if (story.sagaId) storiesBySaga.set(story.sagaId, [...(storiesBySaga.get(story.sagaId) ?? []), story.id]);
  }
  return pages
    .filter((page) => !page.archived && !page.in_trash)
    .filter((page) => select(page, "Estado ficha") === "Publicada")
    .map((page) => mapSaga(page, storiesBySaga))
    .sort((a, b) => a.name.localeCompare(b.name, "es"));
}

export async function getSagaBySlug(slug: string, storiesPromise?: ReturnType<typeof getStories>): Promise<Saga | null> {
  if (!validSlug(slug)) return null;
  return (await getSagas(storiesPromise)).find((saga) => saga.slug === slug) ?? null;
}
