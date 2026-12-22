import Link from "next/link";
import { AuthorIndex } from "./author-index";
import { Breadcrumbs } from "./breadcrumbs";
import { EditorialListContent, editorialIndex, readingChoices } from "./editorial-list-content";
import { EditorialImage } from "./editorial-image";
import { StoryGrid } from "./story-grid";
import { getEditorialBlocks, getSeoPages, storiesForSeoPage, type Author, type Saga, type SeoPage, type Story } from "@/lib/notion";

function paragraphs(value: string) {
  return value.split(/\n\s*\n/).filter(Boolean).map((paragraph, index) => <p key={index}>{paragraph}</p>);
}

function faqParagraphs(value: string) {
  return value.split(/\n\s*\n/).filter(Boolean).map((paragraph, index) => {
    const match = paragraph.match(/^([^?]+\?)\s*([\s\S]*)$/);
    return match
      ? <p key={index}><strong>{match[1]}</strong><span>{match[2]}</span></p>
      : <p key={index}>{paragraph}</p>;
  });
}

export async function SeoContent({
  page,
  stories,
  authors,
  sagas,
}: {
  page: SeoPage;
  stories: Story[];
  authors: Author[];
  sagas: Saga[];
}) {
  const relatedStories = storiesForSeoPage(page, stories, authors, sagas);
  const authorNames = Object.fromEntries(authors.map((author) => [author.id, author.name]));
  const relatedAuthorIds = new Set(page.authorIds);
  if (page.pageType === "BooksLikeLanding") {
    for (const story of relatedStories) if (story.authorId) relatedAuthorIds.add(story.authorId);
  }
  const relatedAuthors = authors.filter((author) => relatedAuthorIds.has(author.id));
  const relatedSagas = sagas.filter((saga) => page.sagaIds.includes(saga.id));
  const [editorialBlocks, seoPages] = await Promise.all([getEditorialBlocks(page.id), getSeoPages()]);
  const notionPathsById = Object.fromEntries([
    ...stories.map((story) => [story.id, `/historias/${story.slug}`]),
    ...authors.map((author) => [author.id, `/autoras/${author.slug}`]),
    ...sagas.map((saga) => [saga.id, `/sagas/${saga.slug}`]),
    ...seoPages.map((seoPage) => [seoPage.id, seoPage.path]),
  ].map(([id, path]) => [id.replaceAll("-", "").toLowerCase(), path]));
  const booksLike = page.pageType === "BooksLikeLanding";
  const mainStory = booksLike
    ? page.mainStoryIds.map((id) => stories.find((story) => story.id === id)).find(Boolean)
    : undefined;
  const covers = !booksLike && page.section === "listas"
    ? relatedStories.filter((story) => story.coverUrl).slice(0, 4)
    : [];
  const firstSectionIndex = editorialBlocks.findIndex((block) => block.type === "heading_2" || block.type === "divider");
  const introEnd = firstSectionIndex < 0 ? editorialBlocks.length : firstSectionIndex;
  const heroBlocks = booksLike ? editorialBlocks.slice(0, introEnd) : [];
  const contentBlocks = booksLike ? editorialBlocks.slice(introEnd) : editorialBlocks;

  const choices = booksLike ? readingChoices(page.path, contentBlocks, stories, notionPathsById) : [];
  const indexItems = [
    ...(editorialBlocks.length > 0 ? editorialIndex(contentBlocks, booksLike, relatedStories.length > 0) : []),
    ...(editorialBlocks.length === 0 && !booksLike && page.intro ? [{ id: "introduccion", title: "Introducción" }] : []),
    ...(editorialBlocks.length === 0 && relatedStories.length > 0 ? [{ id: "libros-recomendados", title: "Libros recomendados" }] : []),
    ...(relatedAuthors.length > 0 ? [{ id: "autoras-relacionadas", title: "Autoras relacionadas" }] : []),
    ...(relatedSagas.length > 0 ? [{ id: "sagas-relacionadas", title: "Sagas relacionadas" }] : []),
    ...(editorialBlocks.length === 0 && page.faqs ? [{ id: "preguntas-frecuentes", title: "Preguntas frecuentes" }] : []),
    ...(editorialBlocks.length === 0 && page.conclusion ? [{ id: "para-terminar", title: "Para terminar" }] : []),
  ];

  return (
    <main className={`catalog-page${page.section === "listas" ? " list-detail-page" : ""}${booksLike ? " books-like-page" : ""}`}>
      <Breadcrumbs items={[{ label: "Listas", href: "/listas" }, { label: page.heading }]} structuredDataPath={page.path} />
      <header className={`page-heading${covers.length > 0 ? " list-hero-with-covers" : ""}${mainStory?.coverUrl ? " books-like-hero" : ""}`}>
        <div className="list-hero-copy">
          {booksLike ? (page.topic ? <p className="eyebrow">{page.topic}</p> : null) : <p className="eyebrow">Lista editorial</p>}
          <h1>{page.heading}</h1>
          {!booksLike && (page.summary || page.description) ? <p>{page.summary || page.description}</p> : null}
          {choices.length > 0 ? (
            <nav className="reading-choices" aria-label="Elige tu próxima lectura">
              {choices.map(({ label, story, id }) => (
                <div key={id}>
                  <a href={`#seccion-${id}`}><span>{label}</span><span aria-hidden="true">↓</span></a>
                  <Link href={`/historias/${story.slug}`}><span>Ver ficha de {story.title}</span><span aria-hidden="true">→</span></Link>
                </div>
              ))}
            </nav>
          ) : null}
          {heroBlocks.length > 0 ? <EditorialListContent blocks={heroBlocks} stories={relatedStories} authorNames={authorNames} booksLike notionPathsById={notionPathsById} />
            : booksLike && page.intro ? <div className="books-like-hero-intro">{paragraphs(page.intro)}</div> : null}
          {mainStory ? <nav className={choices.length ? "reading-original" : "books-like-hero-actions"} aria-label={`Explorar ${mainStory.title}`}>
            <Link href={`/historias/${mainStory.slug}`}>{choices.length ? `Ver ficha de ${mainStory.title}` : "Ver ficha del libro"}</Link>
            {mainStory.amazonUrl ? <a className="books-like-amazon" href={mainStory.amazonUrl} data-amazon-placement="cabecera" data-amazon-book={mainStory.title}
              target="_blank" rel="sponsored noopener noreferrer">Ver en Amazon <span aria-hidden="true">↗</span></a> : null}
          </nav> : null}
        </div>
        {mainStory?.coverUrl ? <Link className="books-like-hero-cover" href={`/historias/${mainStory.slug}`}>
          <EditorialImage src={mainStory.coverUrl!} alt={`Portada de ${mainStory.title}`}
            width={240} height={354} sizes="(max-width: 600px) 180px, 240px" loading="eager" fetchPriority="high" />
        </Link> : null}
        {covers.length > 0 ? <div className="list-hero-art" aria-label="Portadas de libros de la lista">
          <div className={`list-cover-stack list-cover-stack-${covers.length}`}>
            {covers.map((story) => <EditorialImage key={story.id} src={story.coverUrl!} alt={`Portada de ${story.title}`}
              width={190} height={280} sizes="(max-width: 600px) 110px, 190px" loading="eager" fetchPriority="high" />)}
          </div>
        </div> : null}
      </header>
      <AuthorIndex name={page.title} items={indexItems}>
        <div className="list-detail-content">
      {editorialBlocks.length > 0 ? <EditorialListContent blocks={contentBlocks} stories={relatedStories} authorNames={authorNames} booksLike={booksLike} notionPathsById={notionPathsById} /> : (
        <>
          {!booksLike && page.intro ? <section className="story-section seo-intro-section"><h2 id="introduccion">Introducción</h2>{paragraphs(page.intro)}</section> : null}
          {relatedStories.length > 0 ? <section className="story-section seo-books-section home-story-cards"><h2 id="libros-recomendados">Libros recomendados</h2><StoryGrid stories={relatedStories} authorNames={authorNames} headingLevel={3} showActions={booksLike} /></section> : null}
        </>
      )}
      {relatedAuthors.length > 0 ? <section className="story-section"><h2 id="autoras-relacionadas">Autoras relacionadas</h2><ul className="link-list">{relatedAuthors.map((author) => <li key={author.id}><Link href={`/autoras/${author.slug}`}>{author.name} →</Link></li>)}</ul></section> : null}
      {relatedSagas.length > 0 ? <section className="story-section"><h2 id="sagas-relacionadas">Sagas relacionadas</h2><ul className="link-list">{relatedSagas.map((saga) => <li key={saga.id}><Link href={`/sagas/${saga.slug}`}>{saga.name} →</Link></li>)}</ul></section> : null}
      {editorialBlocks.length === 0 && page.faqs ? <section className="story-section faq-section"><h2 id="preguntas-frecuentes">Preguntas frecuentes</h2>{faqParagraphs(page.faqs)}</section> : null}
      {editorialBlocks.length === 0 && page.conclusion ? <section className="story-section"><h2 id="para-terminar">Para terminar</h2>{paragraphs(page.conclusion)}</section> : null}
      {editorialBlocks.length === 0 && page.cta ? <p className="entity-note">{page.cta}</p> : null}
        </div>
      </AuthorIndex>
    </main>
  );
}
