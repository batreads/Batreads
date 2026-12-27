"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { EditorialImage } from "../_components/editorial-image";
import {
  booksForCard, filterSagas, readingTypes, sagaFilters, sagaPagePath, sagasPerPage, sagaSuggestions, sorting, statuses,
  type CatalogBook, type CatalogList, type CatalogSaga, type SagaFilters,
} from "@/lib/saga-catalog";
import styles from "./catalog.module.css";

const paths = {
  search: "M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0",
  down: "m6 9 6 6 6-6",
  arrow: "M3 12h18m-7-7 7 7-7 7",
  sort: "M7 20V4L3 8m4-4 4 4m6-4v16l4-4m-4 4-4-4",
};

function Icon({ name }: { name: keyof typeof paths }) {
  return <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>;
}

function bookLabel(saga: CatalogSaga, book: CatalogBook) {
  if (book.position === 0.5) return "Precuela · ";
  if (book.position === null) return "En Batreads · ";
  if (book.position > 1 || book !== saga.books[0]) return "Libro " + book.position + " · ";
  return saga.order === "Flexible" ? "Puedes empezar por " : "Empieza por ";
}

function bookCount(count: number) {
  return count + (count === 1 ? " libro" : " libros");
}

function SagaRow({ saga, book }: { saga: CatalogSaga; book?: CatalogBook }) {
  const reading = saga.standalone ? readingTypes.auto
    : Object.hasOwn(readingTypes, saga.order) ? readingTypes[saga.order as keyof typeof readingTypes] : null;
  const href = "/sagas/" + saga.slug;
  const original = saga.original ? " (" + saga.original + ")" : "";
  const books = booksForCard(saga.books, book);
  return (
    <article className={styles.row}>
      <div className={styles.art}>
        <span className={styles.fan} aria-hidden="true">
          {saga.covers.length ? saga.covers.map((src) => (
            <EditorialImage key={src} src={src} width={60} height={90} sizes="(max-width: 630px) 44px, 60px" alt="" nativeLazy />
          )) : saga.name[0]}
        </span>
        {saga.count > 0 && <span className={styles.count}>{bookCount(saga.count)}</span>}
      </div>
      <div className={styles.copy}>
        <h2><Link className={styles.target} href={href} prefetch={false}
          aria-label={"Ver saga " + saga.name + original + " y su orden de lectura"}>
          {saga.name}
          {original && <span className={styles.original}>{original}</span>}
          <span className={styles.go} aria-hidden="true"><span>Ver saga</span><Icon name="arrow" /></span>
        </Link></h2>
        <div className={styles.meta}>
          {saga.authors.length > 0 && <span className={styles.authors}>
            {saga.authors.map(({ name, slug }, i) => <span key={slug ?? name}>{i > 0 && ", "}
              {slug ? <Link href={"/autoras/" + slug} prefetch={false}>{name}</Link> : name}
            </span>)}
          </span>}
          <span className={styles.info}>
            <span data-state={saga.status}>{saga.status}</span>
            {reading && <span>{reading}</span>}
          </span>
        </div>
        {saga.summary && <p className={styles.summary}>{saga.summary}</p>}
        {books.length > 0 && <p className={styles.book}>
          {books.map((item) => <span key={item.position ?? item.slug ?? item.title}>
            {bookLabel(saga, item)}
            {item.slug ? <Link href={"/historias/" + item.slug} prefetch={false}>{item.title}</Link> : item.title}
          </span>)}
        </p>}
      </div>
    </article>
  );
}

function Suggestions({ related, others }: ReturnType<typeof sagaSuggestions>) {
  return <>
    {related.length > 0 && <section className={styles.section} aria-labelledby="sagas-related-lists-title">
      <div className={styles.sectionHeading}>
        <h2 id="sagas-related-lists-title">Listas relacionadas</h2>
        <Link prefetch={false} href="/listas" aria-label="Ver todas las listas">Ver todas <Icon name="arrow" /></Link>
      </div>
      <ul className={styles.lists}>
        {related.map(({ title, path, cover, description }) => <li key={path}>
          <Link href={path} prefetch={false}>
            {cover && <EditorialImage src={cover} alt="" width={37} height={54} sizes="37px" nativeLazy />}
            <span><strong>{title}</strong>{description && <small>{description}</small>}</span>
            <Icon name="arrow" />
          </Link>
        </li>)}
      </ul>
    </section>}
    {others.length > 0 && <section className={styles.section} aria-labelledby="other-sagas-title">
      <h2 id="other-sagas-title">{others.length === 1 ? "También de " + others[0].name : "Más sagas de estas autoras"}</h2>
      <div className={styles.others}>
        {others.map(({ saga, name }) => <Link key={saga.slug} href={"/sagas/" + saga.slug} prefetch={false}>
          {saga.covers[0] && <EditorialImage src={saga.covers[0]} alt="" width={37} height={54} sizes="37px" nativeLazy />}
          <span><strong>{saga.name}</strong><small>{name}{saga.authors.length > 1 && " y otras autoras"}
            {saga.count > 0 && " · " + bookCount(saga.count)}</small></span>
          <Icon name="arrow" />
        </Link>)}
      </div>
    </section>}
    <nav className={styles.explore} aria-label="Explorar más en Batreads">
      {related.length > 0 ? <Link href="/historias" prefetch={false}>Explorar libros <Icon name="arrow" /></Link>
        : <Link href="/listas" prefetch={false}>Ver todas las listas <Icon name="arrow" /></Link>}
      <Link href="/autoras" prefetch={false}>Buscar por autora <Icon name="arrow" /></Link>
    </nav>
  </>;
}

function Pagination({ page, count, filters, onPage }: {
  page: number;
  count: number;
  filters: SagaFilters;
  onPage: (next: number, href: string) => void;
}) {
  if (count < 2) return null;
  function link(n: number, label: string, text: string | number) {
    const href = sagaPagePath(n, filters) + "#sagas-resultados";
    return <Link key={label} href={href} prefetch={false} aria-label={label}
      aria-current={page === n ? "page" : undefined} onNavigate={(event) => {
        event.preventDefault();
        onPage(n, href);
      }}>{text}</Link>;
  }
  return (
    <nav className={styles.pages} aria-label="Paginación de sagas">
      {page > 1 ? link(page - 1, "Página anterior", "‹") : <span aria-hidden="true">‹</span>}
      {Array.from({ length: count }, (_, i) => link(i + 1, "Página " + (i + 1), i + 1))}
      {page < count ? link(page + 1, "Página siguiente", "›") : <span aria-hidden="true">›</span>}
    </nav>
  );
}

export function SagaExplorer({ items, lists, initialPage, initialFilters }: {
  items: CatalogSaga[];
  lists: CatalogList[];
  initialPage: number;
  initialFilters: SagaFilters;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const resultsHeading = useRef<HTMLDivElement>(null);
  const cancelScroll = useRef<(() => void) | null>(null);
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(initialPage);

  // Next can restore a cached route on Back. Read the filters from this visit's URL.
  useLayoutEffect(() => {
    function restore() {
      cancelScroll.current?.();
      const params = new URLSearchParams(location.search);
      setFilters(sagaFilters(Object.fromEntries(params)));
      setPage(Number(params.get("page")) || 1);
    }
    restore();
    if (location.hash === "#sagas-resultados") resultsHeading.current?.focus({ preventScroll: true });
    window.addEventListener("popstate", restore);
    return () => {
      cancelScroll.current?.();
      window.removeEventListener("popstate", restore);
    };
  }, []);

  function changePage(next: number, href: string) {
    const heading = resultsHeading.current;
    if (!heading) return;
    cancelScroll.current?.();
    const targetY = window.scrollY + heading.getBoundingClientRect().top;
    const navigate = () => {
      cancelScroll.current?.();
      if (next !== page) {
        window.history.pushState(null, "", href);
        setPage(next);
        // Refresh the server metadata for the paginated URL without waiting to show its cards.
        router.refresh();
      }
      heading.focus({ preventScroll: true });
    };

    // Keep the current cards in place during the climb. A shorter last page would
    // otherwise clamp the scroll position before the animation can start.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || window.scrollY <= targetY + 1) {
      heading.scrollIntoView({ behavior: "instant", block: "start" });
      navigate();
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;
    cancelScroll.current = () => {
      controller.abort();
      cancelScroll.current = null;
    };
    // Follow the real scroll position, including browsers without scrollend.
    // Cancel a pending page change if the reader takes over mid-scroll.
    window.addEventListener("scroll", () => {
      if (window.scrollY <= targetY + 1) navigate();
    }, { signal, passive: true });
    for (const event of ["wheel", "pointerdown", "touchstart", "keydown"]) {
      window.addEventListener(event, cancelScroll.current, { signal, passive: true });
    }
    heading.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function update(next: SagaFilters) {
    cancelScroll.current?.();
    setFilters(next);
    setPage(1);
    window.history.replaceState(null, "", sagaPagePath(1, next));
  }

  const results = filterSagas(items, filters);
  const pageCount = Math.ceil(results.length / sagasPerPage);
  const visible = results.slice((page - 1) * sagasPerPage, page * sagasPerPage);
  const suggestions = sagaSuggestions(visible.map(({ saga }) => saga), items, lists);
  return (
    <>
      <form className={styles.controls} action="/sagas" role="search" aria-label="Buscar y filtrar sagas"
        onSubmit={(event) => { event.preventDefault(); input.current?.blur(); }}>
        <label className={styles.search}>
          <Icon name="search" />
          <input ref={input} type="search" name="q" maxLength={120} autoComplete="off" value={filters.q}
            placeholder="Busca por saga, libro o autora" aria-label="Busca por saga, libro o autora"
            onChange={(event) => update({ ...filters, q: event.target.value })} />
        </label>
        <label className={styles.select}>
          <select name="estado" aria-label="Estado de la saga" value={filters.estado}
            onChange={(event) => update({ ...filters, estado: event.target.value })}>
            <option value="">Estado</option>
            {statuses.map((status) => <option key={status}>{status}</option>)}
          </select>
          <Icon name="down" />
        </label>
        <label className={styles.select}>
          <select name="lectura" aria-label="Tipo de lectura" value={filters.lectura}
            onChange={(event) => update({ ...filters, lectura: event.target.value })}>
            <option value="">Tipo de lectura</option>
            {Object.entries(readingTypes).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
          <Icon name="down" />
        </label>
        <div className={styles.tools} id="sagas-resultados" ref={resultsHeading} tabIndex={-1}>
          <span role="status">{results.length} {results.length === 1 ? "saga" : "sagas"}
            {pageCount > 1 && <span className={styles.pageNumber}> Página {page} de {pageCount}</span>}
          </span>
          {(filters.q || filters.estado || filters.lectura || filters.orden !== "az") && (
            <button type="button" onClick={() => {
              update(sagaFilters({}));
              input.current?.focus({ preventScroll: true });
            }}>Limpiar filtros</button>
          )}
          <label className={styles.sort}>
            <Icon name="sort" />
            <select name="orden" aria-label="Ordenar sagas" value={filters.orden}
              onChange={(event) => update({ ...filters, orden: event.target.value })}>
              {Object.entries(sorting).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
            <Icon name="down" />
          </label>
          <noscript><button type="submit">Aplicar filtros</button></noscript>
        </div>
      </form>
      {visible.length > 0 ? <div className={styles.rows}>
        {visible.map(({ saga, book }) => <SagaRow key={saga.slug} saga={saga} book={book} />)}
      </div> : <div className={styles.empty}>
        <h2>No hay coincidencias</h2>Prueba con otro libro o quita algún filtro.
      </div>}
      <Pagination page={page} count={pageCount} filters={filters} onPage={changePage} />
      <Suggestions {...suggestions} />
    </>
  );
}
