"use client";

import { useEffect, useRef, useState } from "react";
import { rememberFilter } from "../_components/navigation-tracking";
import { StoryGrid } from "../_components/story-grid";
import type { Story } from "@/lib/notion";
import { filterKeys, sortLabels, STORIES_PER_PAGE, type FilterDefinition, type FilterKey, type SortKey } from "@/lib/story-catalog";

const moodHeadings: Record<string, string> = {
  "Quiero mucho spice": "Libros de dark romance con mucho spice",
  "Algo muy oscuro": "Libros de dark romance muy oscuros",
  "Romance + thriller": "Libros de dark romance con thriller",
  "De enemigos a amantes": "Libros de dark romance de enemigos a amantes",
  "Reverse harem": "Libros de dark romance reverse harem",
  "Relaciones tóxicas": "Libros de dark romance con relaciones tóxicas",
  "Buena trama": "Libros de dark romance con buena trama",
  "Ritmo rápido": "Libros de dark romance de ritmo rápido",
};

function selectionLabel(key: FilterKey, values: string[]) {
  if (["dark", "spicy", "toxicity", "violence", "plot"].includes(key)) {
    const levels = values.map(Number).sort((a, b) => a - b);
    if (levels.length > 1 && levels.every((level, index) => index === 0 || level === levels[index - 1] + 1)) {
      return `${levels[0]}–${levels.at(-1)}/5`;
    }
    return levels.map((level) => `${level}/5`).join(", ");
  }
  return values.join(" o ");
}

function paginationItems(page: number, pageCount: number) {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, index) => index + 1);
  const pages = new Set([1, pageCount, page - 1, page, page + 1]);
  return [...pages].filter((item) => item >= 1 && item <= pageCount).sort((a, b) => a - b);
}

const navigationKey = "batreads:historias:navigation";

export function StoriesCatalog({
  stories,
  authorNames,
  initialQuery,
  definitions,
  selected,
  moodLabel,
  hasMood,
  trope,
  wattpadAvailable,
  kindleUnlimitedAvailable,
  sort,
  total,
  page,
  pageCount,
}: {
  stories: Story[];
  authorNames: Record<string, string>;
  initialQuery: string;
  definitions: FilterDefinition[];
  selected: Record<FilterKey, string[]>;
  moodLabel: string | null;
  hasMood: boolean;
  trope: string | null;
  wattpadAvailable: boolean;
  kindleUnlimitedAvailable: boolean;
  sort: SortKey;
  total: number;
  page: number;
  pageCount: number;
}) {
  // Prerender real pagination links. Read attribution from the browser only after hydration.
  const [browserQuery, setBrowserQuery] = useState(initialQuery);
  useEffect(() => {
    setBrowserQuery(window.location.search);
  }, [initialQuery]);
  const [panelOpen, setPanelOpen] = useState(false);
  const [openFilter, setOpenFilter] = useState<FilterKey | null>(null);
  const filterAreaRef = useRef<HTMLDivElement>(null);
  const filterButtonsRef = useRef<Partial<Record<FilterKey, HTMLButtonElement>>>({});
  const resultsRef = useRef<HTMLDivElement>(null);

  const activeCount = filterKeys.reduce((count, key) => count + Number(selected[key].length > 0), 0) + Number(Boolean(trope)) + Number(wattpadAvailable) + Number(kindleUnlimitedAvailable);
  const heading = moodLabel ? moodHeadings[moodLabel] ?? `Libros de dark romance · ${moodLabel}` : trope ? `Libros de dark romance · ${trope}` : "Libros de dark romance en español";

  useEffect(() => {
    if (!openFilter) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!filterAreaRef.current?.contains(event.target as Node)) setOpenFilter(null);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenFilter(null);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [openFilter]);

  // A client-side route transition can reuse the static page for a rewritten
  // query. Navigate via the server and restore the catalog controls on arrival.
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(navigationKey);
      sessionStorage.removeItem(navigationKey);
      if (!saved) return;
      const state = JSON.parse(saved);
      if (state.href !== window.location.pathname + window.location.search) return;
      setPanelOpen(state.panelOpen);
      requestAnimationFrame(() => {
        if (state.results) {
          resultsRef.current?.scrollIntoView({
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
            block: "start",
          });
        } else {
          window.scrollTo(0, state.scrollY);
          const key = filterKeys.find((key) => key === state.focus);
          if (key) filterButtonsRef.current[key]?.focus({ preventScroll: true });
        }
      });
    } catch { /* Storage may be disabled. Navigation still works. */ }
  }, []);

  function rememberNavigation(href: string, results: boolean) {
    try {
      sessionStorage.setItem(navigationKey, JSON.stringify({
        href, results, panelOpen, focus: openFilter, scrollY: window.scrollY,
      }));
    } catch { /* Storage is optional. */ }
  }

  function onPageClick(event: React.MouseEvent<HTMLAnchorElement>) {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const { pathname, search } = event.currentTarget;
    if (search === window.location.search) event.preventDefault();
    else rememberNavigation(pathname + search, true);
  }

  function updateUrl(update: (params: URLSearchParams) => void) {
    const params = new URLSearchParams(window.location.search);
    update(params);
    params.delete("page");
    const query = params.toString();
    const href = `/historias${query ? `?${query}` : ""}`;
    const previous = new URLSearchParams(window.location.search);
    const changed = [...filterKeys, "wattpad", "kindle-unlimited", "trope", "mood"].filter(key =>
      JSON.stringify(previous.getAll(key)) !== JSON.stringify(params.getAll(key))
    );
    if (changed.length) rememberFilter(href, changed.join(","));
    rememberNavigation(href, false);
    window.location.assign(href);
  }

  function pageHref(nextPage: number) {
    const params = new URLSearchParams(browserQuery);
    if (nextPage === 1) params.delete("page");
    else params.set("page", String(nextPage));
    const query = params.toString();
    return `/historias${query ? `?${query}` : ""}`;
  }

  function toggleOption(key: FilterKey, value: string) {
    updateUrl((params) => {
      if (hasMood) {
        params.delete("mood");
        filterKeys.forEach((filterKey) => {
          params.delete(filterKey);
          selected[filterKey].forEach((item) => params.append(filterKey, item));
        });
      }
      const next = selected[key].includes(value) ? selected[key].filter((item) => item !== value) : [...selected[key], value];
      params.delete(key);
      next.forEach((item) => params.append(key, item));
    });
  }

  function removeContext(key: "mood" | "trope") {
    updateUrl((params) => params.delete(key));
  }

  function removeGroup(key: FilterKey) {
    updateUrl((params) => {
      if (hasMood) {
        params.delete("mood");
        filterKeys.forEach((filterKey) => {
          params.delete(filterKey);
          if (filterKey !== key) selected[filterKey].forEach((value) => params.append(filterKey, value));
        });
      } else {
        params.delete(key);
      }
    });
  }

  function clearAll() {
    updateUrl((params) => {
      [...filterKeys, "mood", "trope", "wattpad", "kindle-unlimited"].forEach((key) => params.delete(key));
    });
  }

  function toggleAvailability(key: "wattpad" | "kindle-unlimited", checked: boolean) {
    updateUrl((params) => {
      if (checked) params.set(key, "true");
      else params.delete(key);
    });
  }

  return (
    <>
      <header className="page-heading">
        <h1>{heading}</h1>
        <p>Encuentra tu próxima lectura por oscuridad, spice y tropes. Consulta las valoraciones y los warnings de cada libro.</p>
      </header>

      <section className="stories-filter-shell" aria-label="Filtros de libros">
        <div className="stories-results-bar stories-catalog-toolbar">
          <p data-catalog-total={total} role="status">{total} {total === 1 ? "libro" : "libros"}{activeCount > 0 || hasMood ? (total === 1 ? " encontrado" : " encontrados") : " para explorar"}</p>
        <label><select aria-label="Ordenar libros" value={sort} onChange={(event) => updateUrl((params) => {
          if (event.target.value === "recommended") params.delete("sort");
          else params.set("sort", event.target.value);
        })}>{Object.entries(sortLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
            <button className="stories-filter-toggle" type="button" aria-expanded={panelOpen} aria-controls="stories-filter-panel" onClick={() => { setPanelOpen(!panelOpen); setOpenFilter(null); }}>
              <span aria-hidden="true">☷</span> Filtros {activeCount > 0 ? <span className="stories-filter-count">{activeCount}</span> : null}<span className="stories-filter-chevron" aria-hidden="true">⌄</span>
            </button>
        </div>
            {activeCount > 0 ? <div className="stories-filter-chips" aria-label="Filtros aplicados">
              {trope ? <span className="stories-filter-chip">Trope: <strong>{trope}</strong><button type="button" onClick={() => removeContext("trope")} aria-label={`Quitar trope ${trope}`}>×</button></span> : null}
              {definitions.filter(({ key }) => selected[key].length > 0).map(({ key, label }) => (
                <span className="stories-filter-chip" key={key}>
                  {label}: <strong>{selectionLabel(key, selected[key])}</strong>
                  <button type="button" onClick={() => removeGroup(key)} aria-label={`Quitar filtro ${label}`}>×</button>
                </span>
              ))}
              {wattpadAvailable ? <span className="stories-filter-chip">Wattpad<button type="button" onClick={() => toggleAvailability("wattpad", false)} aria-label="Quitar filtro Wattpad">×</button></span> : null}
              {kindleUnlimitedAvailable ? <span className="stories-filter-chip">Kindle Unlimited<button type="button" onClick={() => toggleAvailability("kindle-unlimited", false)} aria-label="Quitar filtro Kindle Unlimited">×</button></span> : null}
              <button className="stories-filter-clear" type="button" onClick={clearAll}>Limpiar todo</button>
            </div> : null}

        {panelOpen ? (
          <div className="stories-filter-panel" id="stories-filter-panel" ref={filterAreaRef}>
            <div className="stories-filter-grid">
              {definitions.map(({ key, label, options }) => (
                <div className="stories-filter-group" key={key}>
                  <button ref={(element) => { filterButtonsRef.current[key] = element ?? undefined; }} className={`stories-filter-trigger${selected[key].length ? " is-active" : ""}`} type="button" aria-expanded={openFilter === key} aria-controls={`stories-filter-options-${key}`} onClick={() => setOpenFilter(openFilter === key ? null : key)}>
                    <span>{label}</span>{selected[key].length > 0 ? <span className="stories-filter-group-count">{selected[key].length}</span> : null}<span className="stories-filter-trigger-chevron" aria-hidden="true">⌄</span>
                  </button>
                  {openFilter === key ? (
                    <div className="stories-filter-options" id={`stories-filter-options-${key}`} aria-label={label}>
                      {options.length ? options.map((value) => (
                        <label className="stories-filter-option" key={value}>
                          <input type="checkbox" checked={selected[key].includes(value)} onChange={() => toggleOption(key, value)} />
                          <span>{["dark", "spicy", "toxicity", "violence", "plot"].includes(key) ? `${value}/5` : value}</span>
                        </label>
                      )) : <p className="stories-filter-no-options">Sin opciones disponibles</p>}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
            <div className="stories-availability-filters" aria-label="Disponibilidad">
              <label className="stories-availability-check">
                <input type="checkbox" checked={wattpadAvailable} onChange={(event) => toggleAvailability("wattpad", event.target.checked)} />
                <span>Disponible en Wattpad</span>
              </label>
              <label className="stories-availability-check">
                <input type="checkbox" checked={kindleUnlimitedAvailable} onChange={(event) => toggleAvailability("kindle-unlimited", event.target.checked)} />
                <span>Disponible en Kindle Unlimited</span>
              </label>
            </div>
            <div className="stories-filter-footer">
              <p><strong>{total}</strong> {total === 1 ? "libro disponible" : "libros disponibles"} con esta selección</p>
              <button type="button" onClick={() => {
                setPanelOpen(false);
                setOpenFilter(null);
                requestAnimationFrame(() => resultsRef.current?.scrollIntoView({
                  behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
                  block: "start",
                }));
              }}>Ver resultados <span aria-hidden="true">→</span></button>
            </div>
          </div>
        ) : null}
      </section>

      <div ref={resultsRef} className="stories-results-anchor" />
      {total > 0 ? <>
        <StoryGrid stories={stories} authorNames={authorNames} prefetch={false} />
        {pageCount > 1 ? <>
        <p className="stories-results-range">Mostrando {(page - 1) * STORIES_PER_PAGE + 1}–{Math.min(page * STORIES_PER_PAGE, total)} de {total}</p>
        <nav className="stories-pagination" aria-label="Paginación de libros">
          {page > 1
            ? <a href={pageHref(page - 1)} onClick={onPageClick}>← Anterior</a>
            : <span className="stories-pagination-disabled" aria-disabled="true">← Anterior</span>}
          <div className="stories-pagination-pages">
            {paginationItems(page, pageCount).map((item, index, items) => <span key={item} className="stories-pagination-item">
              {index > 0 && item - items[index - 1] > 1 ? <span className="stories-pagination-ellipsis" aria-hidden="true">…</span> : null}
              <a href={pageHref(item)} onClick={onPageClick} aria-current={item === page ? "page" : undefined} aria-label={`Página ${item}`}>{item}</a>
            </span>)}
          </div>
          {page < pageCount
            ? <a href={pageHref(page + 1)} onClick={onPageClick}>Siguiente →</a>
            : <span className="stories-pagination-disabled" aria-disabled="true">Siguiente →</span>}
        </nav>
        </> : null}
      </> : (
        <div className="stories-no-results">
          <h2>No hay libros para esta selección</h2>
          <p>Prueba a quitar algún criterio para ver más lecturas.</p>
          {activeCount > 0 ? <button type="button" onClick={clearAll}>Limpiar filtros</button> : null}
        </div>
      )}
    </>
  );
}
