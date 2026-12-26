import Link from "next/link";
import { EditorialImage } from "../_components/editorial-image";
import type { ListCategory } from "@/lib/list-catalog";
import type { SeoPage, Story } from "@/lib/notion";
import styles from "./catalog.module.css";

type Blurb = (string | [text: string, href: string])[];

// Short editorial copy for the index only. New lists use their Notion text.
const copy: Record<string, { title?: string; blurb: Blurb }> = {
  "romance-prohibido-en-espanol": {
    title: "Romance prohibido",
    blurb: ["De la tensión de ", ["Birthday Girl", "/historias/birthday-girl-penelope-douglas"],
      " al dilema de ", ["Prohibido", "/historias/prohibido-tabitha-suzuma"], "."],
  },
  "mafia-romance-en-espanol": {
    title: "Mafia romance",
    blurb: ["Pactos y lealtades en ", ["El olvido más dulce", "/historias/el-olvido-mas-dulce-danielle-lori"],
      " y ", ["Votos letales", "/historias/votos-letales-rachel-rp"], "."],
  },
  "reverse-harem-en-espanol": {
    title: "Reverse harem",
    blurb: ["¿Los secretos de ", ["Spine Ridge", "/sagas/universidad-spine-ridge"],
      " o la revancha de ", ["Losers", "/sagas/losers"], "?"],
  },
  "libros-parecidos-a-god-of-malice": {
    blurb: ["Más obsesión y secretos de campus tras leer a ", ["Rina Kent", "/autoras/rina-kent"], "."],
  },
  "libros-parecidos-a-a-oscuras": {
    blurb: ["Más máscaras y humor negro después de ", ["Navessa Allen", "/autoras/navessa-allen"], "."],
  },
  "libros-parecidos-a-insaciable": {
    blurb: ["Obsesión y suspense tras ", ["Al filo de la oscuridad", "/sagas/al-filo-de-la-oscuridad-leigh-rivers"], "."],
  },
  "libros-parecidos-a-losers": {
    blurb: ["Romances múltiples para después de la ", ["saga Losers", "/sagas/losers"], "."],
  },
  "libros-parecidos-a-little-stranger": {
    blurb: ["Más lecturas si te atrapó el tabú de ", ["Leigh Rivers", "/autoras/leigh-rivers"], "."],
  },
  "libros-parecidos-a-haunting-adeline": {
    blurb: ["Acecho y suspense para después de ", ["Cat and Mouse", "/sagas/cat-and-mouse"], "."],
  },
  "libros-parecidos-a-comeras-flores": {
    blurb: ["Poder e identidad tras leer a ", ["Lucía Solla Sobral", "/autoras/lucia-solla-sobral"], "."],
  },
  "libros-parecidos-a-credence": {
    blurb: ["Convivencia y diferencia de edad al estilo de ", ["Penelope Douglas", "/autoras/penelope-douglas"], "."],
  },
  "mejores-libros-dark-romance": {
    title: "Los mejores libros de dark romance",
    blurb: ["Favoritos con un 5/5, entre ellos ", ["El cazador", "/historias/el-cazador-dark-verse-1"], "."],
  },
  "dark-romance-navideno": {
    title: "Dark romance navideño",
    blurb: ["Humor negro y venganza al estilo de ", ["Feliz Navidark", "/historias/feliz-navidark-anny-peterson"], "."],
  },
  "goodreads-choice-awards-2026-romantica-romantasy-en-espanol": {
    title: "Goodreads Choice Awards 2026",
    blurb: ["Nominados en español, de ", ["Sanguinaria", "/historias/sanguinaria-h-m-wolfe"],
      " a ", ["Rey de la gula", "/historias/rey-de-la-gula"], "."],
  },
};

function catalogTitle(page: SeoPage, category: ListCategory) {
  if (category === "similar") return page.contentTitle.replace(/^Libros parecidos a /i, "").split(":")[0];
  return copy[page.slug]?.title ?? page.heading;
}

type Entry = {
  page: SeoPage;
  category: ListCategory;
  books: Story[];
  reference?: Story;
};

export function RelatedLists({ entries }: { entries: Entry[] }) {
  if (!entries.length) return null;
  return (
    <nav className={styles.related} aria-label="Listas de otras categorías">
      <h2>Otras listas que te pueden gustar</h2>
      {entries.map(({ page, category, books, reference }) => {
        const cover = reference?.coverUrl ?? books.find((book) => book.coverUrl)?.coverUrl;
        const title = catalogTitle(page, category);
        return (
          <Link key={page.id} href={page.path} prefetch={false}>
            {cover && <EditorialImage src={cover} alt="" width={38} height={57} sizes="38px" />}
            {category === "similar" ? `Libros parecidos a ${title}` : title}
          </Link>
        );
      })}
    </nav>
  );
}

export function CatalogCard({ entry, published }: { entry: Entry; published: Set<string> }) {
  const { page, category, books, reference } = entry;
  const similar = category === "similar";
  const covers = similar && reference ? [reference] : books.filter((book) => book.coverUrl).slice(0, 3);
  const label = similar ? null : page.topic === "Premios" ? "Premios"
    : page.pageType === "RankingLanding" ? "Selección"
    : books.length ? `${books.length} ${books.length === 1 ? "libro" : "libros"}` : null;
  const blurb = copy[page.slug]?.blurb;
  const summary = page.summary.trim() || page.description;
  const title = catalogTitle(page, category);

  return (
    <article className={styles.card}>
      {covers.length > 0 && (
        <div className={styles.covers} aria-hidden="true">
          {covers.map((book) => (
            <EditorialImage key={book.id} src={book.coverUrl!} alt="" width={100} height={150}
              sizes="(max-width: 600px) 42px, 54px" className={styles.cover} />
          ))}
        </div>
      )}
      <div className={styles.copy}>
        <h3>
          <Link className={styles.mainLink} href={page.path} prefetch={false}
            aria-label={similar ? `Libros parecidos a ${title}` : undefined}>{title}</Link>
        </h3>
        {blurb || summary ? (
          <p>{blurb ? blurb.map((part) => {
            if (typeof part === "string") return part;
            const [text, href] = part;
            return published.has(href) ? <Link key={href} href={href} prefetch={false}>{text}</Link> : text;
          }) : summary}</p>
        ) : null}
      </div>
      {label && <span className={styles.badge}>{label}</span>}
    </article>
  );
}
