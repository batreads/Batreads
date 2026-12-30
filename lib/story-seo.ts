import type { Story } from "./notion/types";
import { sharingImage, socialImage } from "./seo-metadata";
import { siteUrl } from "./site-url";

type BookInfo = Pick<Story, "slug" | "title" | "coverUrl" | "authorName">;

function coverUrl(story: BookInfo) {
  return story.coverUrl ? URL.parse(story.coverUrl, siteUrl)?.href : undefined;
}

export function storySocialImage(story: BookInfo & Pick<Story, "ogImageUrl">) {
  const custom = sharingImage(story.ogImageUrl, story.title);
  if (custom) return custom;
  const url = coverUrl(story);
  return url ? { url, alt: `Portada de ${story.title}` } : socialImage;
}

export function storyJsonLd(story: BookInfo) {
  const image = coverUrl(story);
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebPage",
    url: new URL(`/historias/${story.slug}`, siteUrl).href,
    primaryImageOfPage: image ? { "@type": "ImageObject", url: image } : undefined,
    mainEntity: {
      "@type": "Book",
      name: story.title,
      image,
      author: story.authorName ? { "@type": "Person", name: story.authorName } : undefined,
    },
  }).replace(/</g, "\\u003c");
}
