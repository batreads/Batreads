"use client";

import { useState, type ReactNode } from "react";
import type { ListCategory } from "@/lib/list-catalog";
import styles from "./catalog.module.css";

type Group = {
  id: ListCategory;
  label: string;
  heading: string;
  cards: ReactNode[];
  related: ReactNode;
};

export function CatalogFilters({ groups }: { groups: Group[] }) {
  const [selected, setSelected] = useState<ListCategory | "all">("all");
  const current = groups.find((group) => group.id === selected);
  const total = groups.reduce((count, group) => count + group.cards.length, 0);
  const options = [
    { id: "all" as const, label: "Todas", count: total },
    ...groups.map(({ id, label, cards }) => ({ id, label, count: cards.length })),
  ];

  return (
    <>
      {groups.length > 1 && (
        <div className={styles.filters} role="group" aria-label="Filtrar las listas">
          {options.map(({ id, label, count }) => (
            <button type="button" key={id} aria-pressed={selected === id} aria-controls="list-groups"
              onClick={() => setSelected(id)}>
              {label} <span>{count}</span>
            </button>
          ))}
        </div>
      )}
      <div id="list-groups">
        {(current ? [current] : groups).map(({ id, heading, cards }) => {
          const preview = !current && id === "similar" && cards.length > 2;
          return (
            <section key={id} className={styles.section} aria-labelledby={`lists-${id}`}>
              <h2 id={`lists-${id}`}>{heading}</h2>
              <div className={styles.stack}>{preview ? cards.slice(0, 2) : cards}</div>
              {preview && (
                <details className={styles.more}>
                  <summary>
                    <span>Ver las {cards.length} listas ↓</span>
                    <span>Ver menos ↑</span>
                  </summary>
                  <div className={styles.stack}>{cards.slice(2)}</div>
                </details>
              )}
            </section>
          );
        })}
        {current?.related}
      </div>
    </>
  );
}
