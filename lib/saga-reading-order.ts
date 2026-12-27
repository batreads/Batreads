import type { Saga, Story } from "./notion/types";

export function parseBookTitles(value: string): string[] {
  return value.split(/→|\r?\n|<br\s*\/?>/i)
    .map((line) => line.trim().replace(/^\d+[.)]\s*/, "").trim())
    .filter(Boolean);
}

export type ReadingOrderEntry<T = Story> = {
  position: number;
  title: string | null;
  story: T | null;
};

export function sagaReadingOrder<T extends Pick<Story, "id" | "title" | "sagaNumber">>(saga: Pick<Saga, "bookCount" | "bookTitles">, stories: T[]): ReadingOrderEntry<T>[] {
  // An optional prequel is listed first in Notion but doesn't renumber the main novels.
  const prequels = stories.filter((story) => story.sagaNumber === 0.5);
  const prequel = prequels.length === 1 ? prequels[0] : null;
  const firstTitle = saga.bookTitles[0]?.replace(/\s*\(0[,.]5\)\s*$/, "").trim();
  const titles = prequel && firstTitle?.toLowerCase() === prequel.title.toLowerCase()
    ? saga.bookTitles.slice(1) : saga.bookTitles;
  const numberedStories = new Map<number, T[]>();
  for (const story of stories) {
    if (story === prequel) continue;
    const position = story.sagaNumber;
    if (position === null || !Number.isSafeInteger(position) || position < 1) {
      console.warn(`Historia ${story.id}: N.º en saga ausente o inválido; no se asigna una posición.`);
      continue;
    }
    numberedStories.set(position, [...(numberedStories.get(position) ?? []), story]);
  }
  for (const [position, entries] of numberedStories) {
    if (entries.length > 1) console.warn(`N.º en saga duplicado (${position}): ${entries.map((story) => story.id).join(", ")}. No se enlaza una ficha en esa posición.`);
  }
  const bookCount = saga.bookCount !== null && Number.isSafeInteger(saga.bookCount) && saga.bookCount > 0 ? saga.bookCount : 0;
  const count = Math.max(bookCount, titles.length, ...numberedStories.keys());
  const slots = Array.from({ length: count }, (_, index) => {
    const position = index + 1;
    const entries = numberedStories.get(position);
    const story = entries?.length === 1 ? entries[0] : null;
    return { position, title: story?.title || titles[index] || null, story };
  });
  if (prequel) slots.unshift({ position: 0.5, title: prequel.title, story: prequel });
  return slots;
}
