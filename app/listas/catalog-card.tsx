import Link from "next/link";
import { EditorialImage } from "../_components/editorial-image";
import type { ReactNode } from "react";
import { catalogDescription, catalogHref, catalogLabel, catalogTitle, type ListCategory } from "@/lib/list-catalog";
import type { SeoPage, Story } from "@/lib/notion";
import styles from "./catalog.module.css";

type Entry = {
  page: SeoPage;
  category: ListCategory;
  bookCount: number;
  covers: Story[];
};

function CardDescription({ page, published }: { page: SeoPage; published: Set<string> }) {
  const description = catalogDescription(page);
  if (typeof description === "string") return description ? <p>{description}</p> : null;

  return (
    <p>{description.map((part, index) => {
      const href = catalogHref(part.href, published);
      let content: ReactNode = part.text;
      if (part.bold) content = <strong>{content}</strong>;
      if (part.italic) content = <em>{content}</em>;
      return href ? <Link key={index} href={href} prefetch={false}>{content}</Link>
        : <span key={index}>{content}</span>;
    })}</p>
  );
}

export function RelatedLists({ entries }: { entries: Entry[] }) {
  if (!entries.length) return null;
  return (
    <nav className={styles.related} aria-label="Listas de otras categorías">
      <h2>Otras listas que te pueden gustar</h2>
      {entries.map(({ page, category, covers }) => {
        const cover = covers[0]?.coverUrl;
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
  const { page, category, covers, bookCount } = entry;
  const similar = category === "similar";
  const label = catalogLabel(page, category, bookCount);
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
        <CardDescription page={page} published={published} />
      </div>
      {label && <span className={styles.badge}>{label}</span>}
    </article>
  );
}
