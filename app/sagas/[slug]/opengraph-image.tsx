import { getSagaBySlug, getStories } from "@/lib/notion";
import { createCollectionOpenGraphImage, createOpenGraphImage, OG_SIZE } from "@/lib/og-image";

export const alt = "Saga de dark romance en Batreads";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 43200;
export const runtime = "nodejs";

// Generate each image on first request and reuse it until revalidation.
export function generateStaticParams() {
  return [];
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  try {
    const slug = (await params).slug;
    const storiesPromise = getStories();
    const [saga, stories] = await Promise.all([getSagaBySlug(slug, storiesPromise), storiesPromise]);
    if (saga) {
      const storyIds = new Set(saga.storyIds);
      return await createCollectionOpenGraphImage({
        title: saga.name,
        kind: "saga",
        coverUrls: stories
          .filter((story) => storyIds.has(story.id))
          .map((story) => story.coverUrl)
          .filter((cover): cover is string => Boolean(cover))
          .slice(0, 3),
      });
    }
  } catch (error) {
    console.error("No se pudo generar la imagen Open Graph de la saga:", error);
  }
  return createOpenGraphImage();
}
