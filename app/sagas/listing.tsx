import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "../_components/breadcrumbs";
import { sagaQueryKeys, type CatalogQuery } from "@/lib/catalog-params";
import { getAuthors, getSagas, getSeoPages, getStories } from "@/lib/notion";
import { filterSagas, sagaFilters, sagaPagePath, sagasPerPage } from "@/lib/saga-catalog";
import { websiteOpenGraph } from "@/lib/seo-metadata";
import { sagaCatalog } from "./catalog-data";
import { SagaExplorer } from "./saga-explorer";
import styles from "./catalog.module.css";

function pageNumber({ page }: CatalogQuery) {
  if (page === undefined) return 1;
  return typeof page === "string" && /^[1-9]\d*$/.test(page) && Number.isSafeInteger(Number(page)) ? Number(page) : null;
}

export function listingMetadata(params: CatalogQuery = {}): Metadata {
  const filtered = sagaQueryKeys.some((key) => params[key] !== undefined);
  const canonical = filtered ? "/sagas" : sagaPagePath(pageNumber(params) ?? 1);
  return {
    title: "Sagas de dark romance: libros y orden de lectura | Batreads",
    description: "Explora sagas de dark romance, descubre sus libros y autoras y consulta el orden de lectura. Conoce qué historias son autoconclusivas y cómo se conectan.",
    alternates: { canonical },
    openGraph: websiteOpenGraph(canonical),
    ...(filtered && { robots: { index: false, follow: true } }),
  };
}

export async function Listing({ query = {} }: { query?: CatalogQuery }) {
  const page = pageNumber(query);
  if (!page) notFound();
  const storiesPromise = getStories();
  const [sagas, stories, authors, seoPages] = await Promise.all([
    getSagas(storiesPromise), storiesPromise, getAuthors(), getSeoPages(),
  ]);
  const { items, lists } = await sagaCatalog(sagas, stories, authors, seoPages);
  const filters = sagaFilters(query);
  if (page > 1 && (page - 1) * sagasPerPage >= filterSagas(items, filters).length) notFound();

  return (
    <main className={"catalog-page sagas-catalog-page " + styles.catalog}>
      <Breadcrumbs items={[{ label: "Sagas" }]} structuredDataPath={sagaPagePath(page)} />
      <header className={styles.heading}>
        <h1>Sagas de dark romance y su orden de lectura</h1>
        <p>Descubre por dónde empezar, qué <Link href="/historias" prefetch={false}>libros</Link> son
          autoconclusivos y qué sagas siguen a la misma pareja. Explora más historias de tus{" "}
          <Link href="/autoras" prefetch={false}>autoras</Link> favoritas o encuentra tu próxima saga en nuestras{" "}
          <Link href="/listas" prefetch={false}>listas</Link>.
        </p>
      </header>
      {items.length > 0
        ? <SagaExplorer items={items} lists={lists} initialPage={page} initialFilters={filters} />
        : <p>Todavía no hay sagas con historias publicadas.</p>}
    </main>
  );
}
