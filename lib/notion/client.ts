import { workAsyncStorage } from "next/dist/server/app-render/work-async-storage.external.js";
import type { NotionPage } from "./types";

const NOTION_API = "https://api.notion.com/v1";
const NOTION_VERSION = "2026-03-11";

const editorialInterval = 6 * 60 * 60;
const editorialRoutes = new Set([
  "/", "/sitemap.xml", "/listas", "/listas/[slug]",
  "/historias", "/historias/[slug]", "/historias/listado/consulta",
  "/autoras", "/autoras/[slug]", "/autoras/listado/consulta",
  "/sagas", "/sagas/[slug]", "/sagas/listado/consulta",
]);
const dailyRoutes = new Set(["/apoya", "/politica-de-cookies", "/condiciones-y-aviso-legal"]);

// The shared not-found component fetches recommendations even on legal pages.
// Its data must not shorten the ISR interval of the route being rendered.
function notionRevalidateSeconds(route = "") {
  if (editorialRoutes.has(route)) return editorialInterval;
  if (dailyRoutes.has(route)) return 24 * 60 * 60;
  return 3600;
}

export function getStoriesDataSourceId(): string {
  const id = process.env.NOTION_HISTORIAS_DATA_SOURCE_ID;

  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
    throw new Error("Falta NOTION_HISTORIAS_DATA_SOURCE_ID o no es válido.");
  }

  return id;
}

export async function notionRequest<T>(
  path: string,
  options: { method?: "GET" | "POST"; body?: unknown } = {},
): Promise<T> {
  const token = process.env.NOTION_TOKEN;

  if (!token) {
    throw new Error("Falta NOTION_TOKEN para consultar Notion.");
  }

  const revalidate = notionRevalidateSeconds(workAsyncStorage.getStore()?.route);
  const requestOptions = {
    method: options.method ?? "GET",
    headers: {
      // Keep cached story responses from before the Imagen OG schema change separate.
      ...(path === `/data_sources/${process.env.NOTION_HISTORIAS_DATA_SOURCE_ID}/query` ? { "X-Batreads-Story-Schema": "2" } : {}),
      // Next keys the data cache by headers, but not by next.revalidate.
      ...(revalidate === editorialInterval ? {} : { "X-Batreads-Cache": String(revalidate) }),
      Authorization: `Bearer ${token}`,
      "Notion-Version": NOTION_VERSION,
      "Content-Type": "application/json",
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    next: { revalidate },
  };
  let response = await fetch(`${NOTION_API}${path}`, requestOptions);
  for (let retry = 0; response.status === 429 && retry < 4; retry += 1) {
    const retryAfter = response.headers.get("Retry-After");
    const seconds = retryAfter === null ? NaN : Number(retryAfter);
    const delay = Number.isFinite(seconds) && seconds >= 0 ? seconds * 1000 : 1000 * 2 ** retry;
    await new Promise((resolve) => setTimeout(resolve, delay));
    response = await fetch(`${NOTION_API}${path}`, requestOptions);
  }

  if (!response.ok) {
    throw new Error(`La API de Notion respondió ${response.status}.`);
  }

  return (await response.json()) as T;
}

export function isNotionPage(value: unknown): value is NotionPage {
  if (typeof value !== "object" || value === null) return false;

  const page = value as Partial<NotionPage>;
  return (
    page.object === "page" &&
    typeof page.id === "string" &&
    typeof page.properties === "object" &&
    page.properties !== null
  );
}
