type Send = (command: "event", name: string, params: Record<string, string | number>) => void;
const pending = "batreads:pending-filter";
let enabled = false;

// Only carry the filter action across the full navigation, never the search text.
export function rememberFilter(href: string, filter: string) {
  if (!enabled) return;
  try {
    sessionStorage.setItem(pending, JSON.stringify({ href, filter, time: Date.now() }));
  } catch { /* Storage is optional. */ }
}

export function forgetFilter() {
  try { sessionStorage.removeItem(pending); } catch { /* Storage is optional. */ }
}

function reportResults(send: Send) {
  let raw;
  try { raw = sessionStorage.getItem(pending); } catch { return; }
  if (!raw) return;
  forgetFilter();
  const total = document.querySelector<HTMLElement>("[data-catalog-total]")?.dataset.catalogTotal;
  if (!total || !/^\d+$/.test(total)) return;
  let action;
  try { action = JSON.parse(raw); } catch { return; }
  if (action?.href !== location.pathname + location.search ||
      typeof action.filter !== "string" || !Number.isFinite(action.time) ||
      Math.abs(Date.now() - action.time) > 120000) return;
  send("event", "apply_filter", {
    page_path: location.pathname, filter_type: action.filter, result_count: Number(total),
  });
}

export function trackNavigation(send: Send) {
  enabled = true;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready, { once: true });
  else ready();
  function ready() { reportResults(send); }

  function click(event: MouseEvent) {
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
    if (!link || link.origin !== location.origin) return;
    const page_path = location.pathname;
    if (link.matches(".home-mood-card")) {
      const mood = new URL(link.href).searchParams.get("mood");
      const count = Number(link.dataset.moodTotal);
      if (mood && Number.isInteger(count)) send("event", "select_mood", { page_path, mood, result_count: count });
      return;
    }
    const index = link.closest(".author-index-desktop, .author-index-dialog, .reading-choices");
    const table = link.closest("table, .author-reading-mobile");
    const related = link.closest("[data-related-books]");
    const placement = index ? "indice" : table ? "tabla" : related ? "relacionados"
      : link.closest(".book-carousel") ? "carrusel" : link.closest(".story-grid") ? "tarjeta"
      : link.closest("header") ? "cabecera" : "contenido";
    const params = { page_path, link_location: placement, destination_path: link.pathname };
    if ((index || table) && link.closest(".list-detail-page, .books-like-page")) {
      send("event", index ? "click_list_index" : "click_list_table", {
        ...params, section_id: link.hash.slice(1) || link.closest("section")?.id || "sin_seccion",
      });
    }
    const story = link.pathname.match(/^\/historias\/([^/]+)\/?$/);
    if (!story) return;
    const details = { ...params, story_slug: story[1] };
    send("event", "open_story", details);
    if (related) send("event", "click_related_story", details);
  }
  document.addEventListener("click", click, { capture: true });
  return () => {
    enabled = false;
    document.removeEventListener("DOMContentLoaded", ready);
    document.removeEventListener("click", click, { capture: true });
    forgetFilter();
  };
}
