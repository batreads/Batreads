import { Fragment } from "react";
import { ListCard, ListCardGrid } from "@/app/_components/list-card";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "../../_components/breadcrumbs";
import { SagaFaqItem } from "../../_components/saga-faq-item";
import { getAuthors, getSagaBySlug, getSagas, getSeoPages, getStories, type Story } from "@/lib/notion";
import { getSagaBooks } from "@/lib/notion/stories";
import { sagaListRecommendations } from "@/lib/saga-list-recommendations";
import { sagaDescription, websiteOpenGraph } from "@/lib/seo-metadata";
import { sagaDarkIndex } from "@/lib/saga-dark-index";
import { sagaReadingOrder } from "@/lib/saga-reading-order";
import { siteUrl } from "@/lib/site-url";
import "./saga.css";

export const revalidate = 21600;

type PageProps = { params: Promise<{ slug: string }> };

function paragraphs(value: string): string[] {
  return value.split(/(?:<br\s*\/?>\s*){2,}|\n\s*\n/i)
    .map((part) => part.replace(/<br\s*\/?>/gi, " ").trim())
    .filter(Boolean);
}

export async function generateStaticParams() {
  return (await getSagas()).map((saga) => ({ slug: saga.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const saga = await getSagaBySlug((await params).slug);
  return saga
    ? {
        title: saga.seoTitle || `${saga.name} · Batreads`,
        description: sagaDescription(saga),
        alternates: { canonical: `/sagas/${saga.slug}` },
        openGraph: websiteOpenGraph(`/sagas/${saga.slug}`),
      }
    : { title: "Saga no encontrada · Batreads" };
}

function SagaBook({ story, number, title, namedCta }: { namedCta: boolean; story: (Pick<Story, "title" | "coverUrl" | "hook" | "subgenres" | "tropes" | "amazonUrl"> & { slug: string | null }) | null; number: number; title?: string }) {
  if (!story) return (
    <article className="saga-book saga-book-pending">
      <div className="saga-book-art saga-book-art-pending" aria-hidden="true">
        <span className="saga-book-number">{number.toString().padStart(2, "0")}</span>
        <span className="saga-book-cover saga-book-cover-pending" />
      </div>
      <div className="saga-book-copy">
        <p className="saga-kicker">Libro {number}</p>
        <h3>{title || "Título por confirmar"}</h3>
        <p className="saga-book-state">Sin reseña en Batreads</p>
      </div>
    </article>
  );

  const href = story.slug ? `/historias/${story.slug}` : null;
  const cover = story.coverUrl ? <img src={story.coverUrl} alt={`Portada de ${story.title}`} /> : <span>Batreads</span>;
  return (
    <article className="saga-book">
      <div className="saga-book-art">
        <span className="saga-book-number" aria-hidden="true">{number === 0.5 ? "0,5" : number.toString().padStart(2, "0")}</span>
        {href ? <Link className="saga-book-cover" href={href} aria-label={`Ver ficha de ${story.title}`}>{cover}</Link>
          : <span className="saga-book-cover">{cover}</span>}
      </div>
      <div className="saga-book-copy">
        <p className="saga-kicker">{number === 0.5 ? "Precuela" : `Libro ${number}`}</p>
        <h3>{href ? <Link href={href}>{story.title}</Link> : story.title}</h3>
        {story.hook ? <p className="saga-book-hook">{story.hook}</p> : null}
        {story.subgenres[0] || story.tropes[0] ? (
          <div className="story-card-taxonomy saga-book-tags">
            {story.subgenres[0] ? <span className="story-card-tag" aria-label={`Subgénero: ${story.subgenres[0]}`}><img src="/icons/tag.svg" alt="" width="12" height="12" />{story.subgenres[0]}</span> : null}
            {story.tropes[0] ? <span className="story-card-tag" aria-label={`Trope: ${story.tropes[0]}`}><img src="/icons/tag.svg" alt="" width="12" height="12" />{story.tropes[0]}</span> : null}
          </div>
        ) : null}
        <div className="saga-actions">
          {href ? <Link className="saga-button saga-button-primary" href={href}>Ver ficha <span aria-hidden="true">→</span></Link> : null}
          {story.amazonUrl ? <a className={namedCta ? "saga-button saga-book-amazon" : "saga-button"} href={story.amazonUrl} data-amazon-placement="tarjeta" data-amazon-book={story.title} target="_blank" rel="noopener noreferrer">{namedCta ? `Ver ${story.title} en Amazon` : "Amazon"} <span aria-hidden="true">↗</span></a> : null}
        </div>
      </div>
    </article>
  );
}

export default async function SagaPage({ params }: PageProps) {
  const { slug } = await params;
  const [sagas, stories, authors, seoPages] = await Promise.all([getSagas(), getStories(), getAuthors(), getSeoPages()]);
  const saga = sagas.find((entry) => entry.slug === slug);
  if (!saga) notFound();

  const sagaStories = stories.filter((story) => story.sagaId === saga.id)
    .sort((a, b) => (a.sagaNumber ?? Number.MAX_SAFE_INTEGER) - (b.sagaNumber ?? Number.MAX_SAFE_INTEGER) || a.title.localeCompare(b.title, "es"));
  const sagaAuthors = authors.filter((author) => saga.authorIds.includes(author.id) || sagaStories.some((story) => story.authorId === author.id));
  const authorIds = new Set(sagaAuthors.map((author) => author.id));
  const relatedSagas = sagas.filter((entry) => entry.id !== saga.id && (
    entry.authorIds.some((id) => authorIds.has(id))
    || sagaAuthors.some((author) => author.sagaIds.includes(entry.id))
    || stories.some((story) => story.sagaId === entry.id && story.authorId !== null && authorIds.has(story.authorId))
  )).slice(0, 3);
  const sagaBooks = await getSagaBooks(saga.id);
  const listRecommendations = sagaListRecommendations(seoPages, sagaBooks, saga, authors);
  const relatedLists = listRecommendations.pages.slice(0, Math.max(0, 3 - relatedSagas.length));
  const publishedSlugs = new Map(sagaStories.map((story) => [story.id, story.slug]));
  const bookSlots = sagaReadingOrder(saga, sagaBooks.map((book) => ({
    ...book, slug: publishedSlugs.get(book.id) ?? null,
  })));
  const isEdgeOfDarkness = saga.slug === "al-filo-de-la-oscuridad-leigh-rivers";
  const namedCta = saga.slug === "la-telarana-del-silencio";
  const firstBook = bookSlots[0]?.story;
  const total = bookSlots.length;
  const hasProgress = total > 0 && sagaStories.length > 0 && sagaStories.length <= total;
  const covers = sagaBooks.filter((book) => book.coverUrl).sort((a, b) =>
    (a.sagaNumber ?? Infinity) - (b.sagaNumber ?? Infinity) || a.title.localeCompare(b.title, "es")
  );
  const darkIndex = sagaDarkIndex(sagaStories);
  const readingOrderItems = bookSlots.flatMap(({ story, title }, index) => title ? [{
    "@type": "ListItem",
    position: index + 1,
    name: title,
    ...(story?.slug ? { url: new URL(`/historias/${story.slug}`, siteUrl).toString() } : {}),
  }] : []);
  const readingOrderJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": new URL(`/sagas/${saga.slug}#orden`, siteUrl).toString(),
    name: `Libros de ${saga.name} en orden`,
    itemListOrder: "https://schema.org/ItemListOrderAscending",
    numberOfItems: readingOrderItems.length,
    itemListElement: readingOrderItems,
  };

  return (
    <main className="catalog-page saga-page">
      {readingOrderItems.length > 0 ? <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify(readingOrderJsonLd).replace(/</g, "\\u003c"),
      }} /> : null}
      <Breadcrumbs items={[{ label: "Sagas", href: "/sagas" }, { label: saga.name }]} structuredDataPath={`/sagas/${saga.slug}`} />

      <header className="saga-hero">
        <div className="saga-hero-heading">
          <h1>{saga.h1 || saga.name}</h1>
          {sagaAuthors.length > 0 && (
            <div className="story-hero-details">
              <p className="story-hero-author">
                <span className="story-hero-detail-label">{sagaAuthors.length === 1 ? "Autora" : "Autoras"}</span>
                {sagaAuthors.map(({ id, slug, name }, index) => (
                  <Fragment key={id}>{index > 0 && ", "}<Link href={`/autoras/${slug}`}>{name}</Link></Fragment>
                ))}
              </p>
            </div>
          )}
        </div>
        <div className="saga-hero-copy">
          {saga.intro ? <div className="saga-hero-intro">{paragraphs(saga.intro).map((part) => <p key={part}>{part}</p>)}</div> : null}
          <ul className="story-hero-tropes saga-tags">
            {saga.readingOrder ? <li><img src="/icons/hero-ku.svg" alt="" width="14" height="14" />Orden {saga.readingOrder.toLowerCase()}</li> : null}
            {saga.standalone === "Sí" ? <li><img src="/icons/hero-ku.svg" alt="" width="14" height="14" />Autoconclusivos</li> : null}
            {saga.bookRelationship ? <li><img src="/icons/hero-ku.svg" alt="" width="14" height="14" />{saga.bookRelationship}</li> : null}
          </ul>
          <div className="saga-actions">
            {firstBook?.amazonUrl ? <a className="saga-button saga-button-primary" href={firstBook.amazonUrl} data-amazon-placement="cabecera" data-amazon-book={firstBook.title} target="_blank" rel="noopener noreferrer" aria-label={namedCta ? undefined : `Ver en Amazon: ${firstBook.title} (abre en una pestaña nueva)`}>{namedCta ? `Ver ${firstBook.title} en Amazon` : "Ver en Amazon"} <span aria-hidden="true">↗</span></a> : null}
            {bookSlots.length > 0 ? <a className="saga-button" href="#orden">Ver orden de lectura <span aria-hidden="true">↓</span></a> : null}
          </div>
        </div>
        <div className="saga-hero-art" aria-label="Portadas de los libros de la saga">
          {covers.length > 0 ? (
            <div className="saga-cover-gallery">
              <div className="saga-cover-row" style={{ "--gaps": Math.max(1, covers.length - 1) } as React.CSSProperties}>
                {covers.map((book, index) => (
                  <img key={book.id} src={book.coverUrl!} alt={`Portada de ${book.title}`} style={{ zIndex: covers.length - index }} />
                ))}
              </div>
            </div>
          ) : saga.coverUrl ? <img className="saga-main-cover" src={saga.coverUrl} alt={`Portada de ${saga.name}`} /> : <span className="saga-art-monogram" aria-hidden="true">{saga.name.slice(0, 1)}</span>}
        </div>
      </header>

      <dl className="saga-facts">
        {saga.status ? <div><dt>Estado</dt><dd>{saga.status}</dd></div> : null}
        {total > 0 ? <div><dt>Libros</dt><dd>{total} {total === 1 ? "libro" : "libros"}{isEdgeOfDarkness ? " + 1 precuela independiente" : ""}</dd></div> : null}
        {saga.standalone ? <div><dt>¿Autoconclusivos?</dt><dd>{saga.standalone}</dd></div> : null}
      </dl>

      {bookSlots.length > 0 ? (
          <section className="saga-section" id="orden">
            <div className="saga-section-heading"><div><p className="saga-kicker">Tu ruta por la saga</p><h2>Libros de {saga.name} en orden</h2></div></div>
            {saga.whyReadInOrder ? <div className="saga-order-explainer">{paragraphs(saga.whyReadInOrder).map((part) => <p key={part}>{part}</p>)}</div> : null}
            {isEdgeOfDarkness ? <div style={{ overflowX: "auto", marginBottom: "2rem" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                <caption style={{ textAlign: "left", fontWeight: 600, paddingBottom: "1rem" }}>¿Qué libros forman la trilogía Al filo de la oscuridad?</caption>
                <thead><tr>{["Orden", "Libro", "Título original", "Papel en la trilogía"].map((heading) => <th scope="col" key={heading} style={{ padding: "0.75rem", borderBottom: "1px solid currentColor" }}>{heading}</th>)}</tr></thead>
                <tbody>{bookSlots.map(({ story, title, position }) => <tr key={position}>
                  <td style={{ padding: "0.75rem" }}>{position}</td>
                  <th scope="row" style={{ padding: "0.75rem" }}>{story?.slug ? <Link href={`/historias/${story.slug}`}>{title}</Link> : title}</th>
                  <td style={{ padding: "0.75rem" }}>{["Insatiable", "Voracious", "Restitution"][position - 1]}</td>
                  <td style={{ padding: "0.75rem" }}>{["Inicio de la historia de Stacey y Kade", "Continuación de la historia", "Cierre de la trilogía"][position - 1]}</td>
                </tr>)}</tbody>
              </table>
            </div> : null}
            {hasProgress ? <div className="saga-progress" aria-label={`${sagaStories.length} de ${total} fichas disponibles en Batreads`}><strong>{sagaStories.length}<span> / {total}</span></strong><span>fichas disponibles en Batreads</span><div className="saga-progress-track"><span style={{ width: `${Math.min(100, sagaStories.length / total * 100)}%` }} /></div></div> : null}
            <div className="saga-books" id="libros">{bookSlots.map(({ story, title, position }) => <SagaBook namedCta={namedCta} key={position} story={story} number={position} title={title ?? undefined} />)}</div>
          </section>
      ) : null}

      {saga.description || sagaStories.length > 0 ? (
        <div className="saga-section saga-about-grid">
        {saga.description ? <>
        <header className="saga-about-heading">
          <p className="saga-kicker">La historia detrás de los libros</p>
          <h2>Sobre {saga.name}</h2>
        </header>
        <section className="saga-intro-section">
          {paragraphs(saga.description).map((part) => <p key={part}>{part}</p>)}
          {sagaAuthors.length > 0 ? <div className="saga-inline-links">{sagaAuthors.map((author) => <Link key={author.id} href={`/autoras/${author.slug}`}>Conoce a {author.name} <span aria-hidden="true">→</span></Link>)}</div> : null}
        </section>
        </> : null}
        {sagaStories.length > 0 ? <section className="saga-dark-index" aria-label="Dark Index de la saga">
          <p className="saga-dark-index-intro">Valoración media de los libros según los indicadores de Batreads. Se calcula en base a la media de todos los libros de la saga que hemos leído.</p>
          <div className="story-hero-metrics" aria-label="Dark Index medio de la saga">
            {darkIndex.map(({ key, label, icon, average, count }) => (
              <div className="story-hero-metric" key={key}>
                <div className="story-hero-metric-heading"><span aria-hidden="true">{icon}</span><strong>{average === null ? "—" : average.toLocaleString("es", { maximumFractionDigits: 1 })}<em>/5</em></strong></div>
                <span className="story-hero-metric-label">{label}</span>
                <span className="story-hero-metric-track" aria-hidden="true"><span style={{ width: `${average === null ? 0 : average * 20}%` }} /></span>
                <span className="saga-metric-count">{count > 0 ? `${count} ${count === 1 ? "libro" : "libros"}` : "Sin valorar"}</span>
              </div>
            ))}
          </div>
        </section> : null}
        </div>
      ) : null}

      {isEdgeOfDarkness ? <section className="saga-section" aria-labelledby="precuela-title">
        <p className="saga-kicker">Lectura complementaria</p>
        <h2 id="precuela-title">Obsesión psicópata: precuela independiente</h2>
        <p>Obsesión psicópata (Psychotic Obsession) pertenece al mismo universo y transcurre antes de la trilogía. Sus protagonistas son Aria Miller y Tobias Mitchell; no es el cuarto volumen de la historia de Stacey y Kade.</p>
        <p>En Batreads recomendamos leerla después de Insaciable, Voracidad y Restitución como lectura adicional. Esta recomendación distingue el orden de lectura de la cronología de los acontecimientos.</p>
        <p>Disponible en español. Sin reseña en Batreads.</p>
      </section> : null}

      {saga.faqs.length > 0 ? <section className="saga-section"><p className="saga-kicker">Resolvemos tus dudas</p><h2>Preguntas frecuentes</h2><div className="saga-faq">{saga.faqs.map(({ question, answer }) => <SagaFaqItem key={question} question={question} answer={answer} />)}</div></section> : null}

      {relatedSagas.length > 0 || relatedLists.length > 0 ? <section className="saga-section saga-related">
        <p className="saga-kicker">Sigue explorando</p><h2>{relatedSagas.length > 0 ? `Qué leer después de ${saga.name}` : listRecommendations.fallback ? "Últimas listas de Batreads" : "Listas relacionadas"}</h2>
        <ListCardGrid>
          {relatedSagas.map((entry) => <Link className="home-list-card author-discover-card saga-related-card" href={`/sagas/${entry.slug}`} key={entry.id}>
              <span className="home-list-card-label">De la misma autora</span>
              <h3>{entry.name}</h3>
              {entry.summaryCards ? <p>{paragraphs(entry.summaryCards)[0]}</p> : null}
              <span className="saga-related-action">Explorar saga <span aria-hidden="true">→</span></span>
            </Link>)}
          {relatedLists.map((page) => <ListCard page={page} stories={stories} key={page.id} />)}
        </ListCardGrid>
      </section> : null}
    </main>
  );
}
