import assert from "node:assert/strict";
import test from "node:test";
import { storyJsonLd, storySocialImage } from "../lib/story-seo.ts";
import { socialImage } from "../lib/seo-metadata.ts";

const story = { slug: "feliz-navidark-anny-peterson", title: "Feliz Navidark",
  authorName: "Anny Peterson", coverUrl: "/images/covers/feliz-navidark.webp" };

test("La ficha y el libro comparten la portada original con las redes", () => {
  for (const coverUrl of [story.coverUrl, "https://example.org/cover.jpg"]) {
    const book = { ...story, coverUrl };
    const expected = new URL(coverUrl, "https://www.batreads.com").href;
    const page = JSON.parse(storyJsonLd(book));
    assert.equal(page.primaryImageOfPage.url, expected);
    assert.equal(page.mainEntity["@type"], "Book");
    assert.equal(page.mainEntity.image, expected);
    assert.equal(storySocialImage(book).url, expected);
  }
});

test("Sin portada, la imagen genérica solo se usa para redes", () => {
  const book = { ...story, coverUrl: null, title: "</script>" };
  const json = storyJsonLd(book);
  assert.ok(!json.includes("<"));
  const page = JSON.parse(json);
  assert.equal(page.primaryImageOfPage, undefined);
  assert.equal(page.mainEntity.image, undefined);
  assert.equal(storySocialImage(book), socialImage);
});

test("Imagen OG solo sustituye la vista social, sin alterar la portada del libro", () => {
  const ogImageUrl = "https://www.batreads.com/images/og/test.jpg";
  const book = { ...story, ogImageUrl };
  assert.deepEqual(storySocialImage(book), { url: ogImageUrl, width: 1200, height: 630, alt: story.title });
  assert.equal(storyJsonLd(book), storyJsonLd(story));
  for (const invalid of ["", null, "http://example.org/a.jpg", "https://", "data:text/plain,x"]) {
    assert.deepEqual(storySocialImage({ ...story, ogImageUrl: invalid }), storySocialImage(story));
  }
});
