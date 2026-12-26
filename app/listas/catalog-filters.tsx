"use client";

import { useLayoutEffect, useState, type ReactNode } from "react";
import type { ListCategory } from "@/lib/list-catalog";
import styles from "./catalog.module.css";

type Group = {
  id: ListCategory;
  label: string;
  heading: string;
  cards: ReactNode[];
  related: ReactNode;
};

type View = { selected: ListCategory | "all"; expanded: boolean };

// Keep the view on this visit only, alongside Next's own router state.
function remember(view: View, scrollY?: number) {
  const { history } = window;
  history.replaceState({ ...history.state, batreadsLists: { ...view, scrollY } }, "");
}

export function CatalogFilters({ groups }: { groups: Group[] }) {
  const [view, setView] = useState<View>({ selected: "all", expanded: false });
  const { selected, expanded } = view;

  useLayoutEffect(() => {
    const saved = window.history.state?.batreadsLists;
    if (!saved) return;
    const group = groups.find(({ id }) => id === saved.selected);
    if (!group && saved.selected !== "all") return;
    setView({ selected: group?.id ?? "all", expanded: saved.expanded === true });
    if (!Number.isFinite(saved.scrollY)) return;
    // The full list must be mounted before restoring a position below the fold.
    const frame = requestAnimationFrame(() => window.scrollTo({ top: saved.scrollY, behavior: "instant" }));
    return () => cancelAnimationFrame(frame);
  }, [groups]);

  function update(next: View) {
    setView(next);
    remember(next);
  }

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
              onClick={() => update({ ...view, selected: id })}>
              {label} <span>{count}</span>
            </button>
          ))}
        </div>
      )}
      <div id="list-groups" onClickCapture={(event) => {
        if (event.target instanceof Element && event.target.closest("a[href]")) remember(view, window.scrollY);
      }}>
        {(current ? [current] : groups).map(({ id, heading, cards }) => {
          const preview = !current && id === "similar" && cards.length > 2;
          return (
            <section key={id} className={styles.section} aria-labelledby={`lists-${id}`}>
              <h2 id={`lists-${id}`}>{heading}</h2>
              <div className={styles.stack}>{preview ? cards.slice(0, 2) : cards}</div>
              {preview && (
                <details className={styles.more} open={expanded} onToggle={(event) => {
                  const open = event.currentTarget.open;
                  if (open !== expanded) update({ ...view, expanded: open });
                }}>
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
