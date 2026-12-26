import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, createBreadcrumbList } from "../_components/breadcrumbs";
import { catalogCovers, groupLists, relatedLists } from "@/lib/list-catalog";
import { getAuthors, getSagas, getSeoPages, getStories, storiesForSeoPage } from "@/lib/notion";
import { websiteOpenGraph } from "@/lib/seo-metadata";
import { siteUrl } from "@/lib/site-url";
import { CatalogCard, RelatedLists } from "./catalog-card";
import { CatalogFilters } from "./catalog-filters";
import styles from "./catalog.module.css";

export const revalidate = 21600;

export const metadata: Metadata = {
  title: "Listas de dark romance y libros recomendados | Batreads",
  description: "Descubre nuestras recomendaciones de dark romance y encuentra tu próxima lectura. Listas de libros seleccionados para ayudarte a elegir qué leer.",
  alternates: { canonical: "/listas" },
  openGraph: websiteOpenGraph("/listas"),
};

const heading = "Listas de dark romance";
const intro = "Elige por trope, subgénero o libro favorito.";

export default async function ListasPage() {
  const [seoPages, stories, authors, sagas] = await Promise.all([
    getSeoPages(), getStories(), getAuthors(), getSagas(),
  ]);
  const published = new Set([
    "/", "/historias", "/autoras", "/sagas", "/listas",
    ...seoPages.map(({ path }) => path),
    ...stories.map(({ slug }) => `/historias/${slug}`),
    ...authors.map(({ slug }) => `/autoras/${slug}`),
    ...sagas.map(({ slug }) => `/sagas/${slug}`),
  ]);
  const byId = new Map(stories.map((story) => [story.id, story]));
  const groups = groupLists(seoPages).map(({ pages, ...category }) => ({
    ...category,
    items: pages.map((page) => {
      const books = storiesForSeoPage(page, stories, authors, sagas);
      return {
        page, category: category.id, bookCount: books.length,
        covers: catalogCovers(page, category.id, books, byId),
        storyIds: [...new Set([...page.mainStoryIds, ...books.map((book) => book.id)])],
      };
    }),
  }));
  const items = groups.flatMap((group) => group.items);
  const sections = groups.map(({ items: entries, ...group }) => ({
    ...group,
    cards: entries.map((entry) => (
      <CatalogCard key={entry.page.id} entry={entry} published={published} />
    )),
    related: <RelatedLists entries={relatedLists(entries, items)} />,
  }));
  const pages = items.map((item) => item.page);
  const listsUrl = new URL("/listas", siteUrl).toString();
  const breadcrumb = createBreadcrumbList([{ label: "Listas" }], "/listas");
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      breadcrumb,
      {
        "@type": "CollectionPage",
        "@id": `${listsUrl}#webpage`,
        url: listsUrl,
        name: heading,
        description: metadata.description,
        inLanguage: "es",
        breadcrumb: { "@id": breadcrumb["@id"] },
        mainEntity: {
          "@type": "ItemList",
          "@id": `${listsUrl}#lists`,
          numberOfItems: pages.length,
          itemListElement: pages.map((page, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: page.heading,
            url: new URL(page.path, siteUrl).toString(),
          })),
        },
      },
    ],
  };
  return (
    <main className={`catalog-page list-index-page ${styles.catalog}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
      }} />
      <Breadcrumbs items={[{ label: "Listas" }]} />
      <header className="page-heading">
        <h1>{heading}</h1>
        <p>
          <span>{intro} </span>Explora <Link href="/historias" prefetch={false}>libros</Link>,{" "}
          <Link href="/autoras" prefetch={false}>autoras</Link> y{" "}
          <Link href="/sagas" prefetch={false}>sagas en orden</Link>.
        </p>
      </header>
      {sections.length ? <CatalogFilters groups={sections} /> : <p>Todavía no hay listas publicadas.</p>}
    </main>
  );
}
