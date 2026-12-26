import type { EditorialText, NotionPage, NotionProperty, NotionRichText } from "./types";

export const validSlug = (value: string) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);

export function property(page: NotionPage, name: string): NotionProperty | undefined {
  return page.properties[name];
}

export function joinText(parts: NotionRichText[] | undefined): string {
  return (parts ?? []).map((part) => part.plain_text ?? part.text?.content ?? "").join("").trim();
}

export function mapRichText(parts: NotionRichText[]): EditorialText[] {
  return parts.map((part) => ({
    text: part.plain_text ?? part.text?.content ?? "",
    href: part.href ?? part.text?.link?.url ?? null,
    bold: part.annotations?.bold ?? false,
    italic: part.annotations?.italic ?? false,
  }));
}

export function text(page: NotionPage, name: string): string {
  const value = property(page, name);
  return value?.type === "title" ? joinText(value.title)
    : value?.type === "rich_text" ? joinText(value.rich_text)
    : "";
}

export function select(page: NotionPage, name: string): string | null {
  const value = property(page, name);
  return value?.type === "select" ? value.select?.name ?? null : null;
}

export function tags(page: NotionPage, name: string): string[] {
  const value = property(page, name);
  return value?.type === "multi_select" ? (value.multi_select ?? []).map((item) => item.name) : [];
}

export function number(page: NotionPage, name: string): number | null {
  const value = property(page, name);
  if (value?.type === "number" && typeof value.number === "number") return value.number;
  return value?.type === "rollup" && typeof value.rollup?.number === "number" ? value.rollup.number : null;
}

export function imageUrl(page: NotionPage, name: string): string | null {
  const value = property(page, name);
  const file = value?.type === "files" ? value.files?.[0] : undefined;
  const candidate = file?.type === "external" ? file.external?.url : file?.file?.url;
  const raw = candidate ?? url(page, name);
  return raw && /^https:\/\//i.test(raw) ? raw : null;
}

export function checkbox(page: NotionPage, name: string): boolean {
  const value = property(page, name);
  return value?.type === "checkbox" && value.checkbox === true;
}

export function url(page: NotionPage, name: string): string | null {
  const value = property(page, name);
  return value?.type === "url" ? value.url ?? null : null;
}

export function relationIds(page: NotionPage, name: string): string[] {
  const value = property(page, name);
  return value?.type === "relation" ? (value.relation ?? []).map((item) => item.id) : [];
}

export function getNotionPageTitle(page: NotionPage): string | null {
  const titleProperty = Object.values(page.properties).find((value) => value.type === "title");
  return titleProperty ? joinText(titleProperty.title) || null : null;
}
