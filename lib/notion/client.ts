import { workAsyncStorage } from "next/dist/server/app-render/work-async-storage.external.js";
import type { NotionPage } from "./types";

const NOTION_API = "https://api.notion.com/v1";
const NOTION_VERSION = "2026-03-11";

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

  // Next also renders the root not-found boundary (including its Notion queries)
  // into every RSC payload. Scope its TTL to the rendering route as well.
  const route = workAsyncStorage.getStore()?.route;
  const listing = route === "/historias" || route === "/autoras" || route === "/sagas";
  const requestOptions = {
    method: options.method ?? "GET",
    headers: {
      // Next keys the data cache by headers, but not by next.revalidate.
      ...(listing ? { "X-Batreads-Cache": "first-page" } : {}),
      Authorization: `Bearer ${token}`,
      "Notion-Version": NOTION_VERSION,
      "Content-Type": "application/json",
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    next: { revalidate: listing ? 14400 : 3600 },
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
