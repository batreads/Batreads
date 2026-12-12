import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { readLocalCover } from "./local-cover";
import { OpenGraphTemplate, type OpenGraphTemplateProps } from "@/components/seo/OpenGraphTemplate";
import { CollectionOpenGraphTemplate, type CollectionOpenGraphTemplateProps } from "@/components/seo/CollectionOpenGraphTemplate";
import { HomeOpenGraphTemplate } from "@/components/seo/HomeOpenGraphTemplate";

export const OG_SIZE = { width: 1200, height: 630 };

function asDataUrl(bytes: Buffer, mime: string): string {
  return `data:${mime};base64,${bytes.toString("base64")}`;
}

const brandAssets = Promise.all([
  readFile(path.join(process.cwd(), "public/images/og-logo.png")),
  readFile(path.join(process.cwd(), "public/fonts/LiberationSerif-Regular.ttf")),
  readFile(path.join(process.cwd(), "public/fonts/Geist-Regular.ttf")),
]).then(([logo, serifFont, sansFont]) => ({
  logoUrl: asDataUrl(logo, "image/png"),
  serifFont,
  sansFont,
}));

let homeBackground: Promise<string> | undefined;
let cardBackground: Promise<string> | undefined;

function getHomeBackground() {
  return homeBackground ??= readFile(path.join(process.cwd(), "public/images/home-hero.png"))
    .then((bytes) => asDataUrl(bytes, "image/png"));
}

function getCardBackground() {
  return cardBackground ??= readFile(path.join(process.cwd(), "public/images/og-background.png"))
    .then((bytes) => asDataUrl(bytes, "image/png"));
}

async function getCoverDataUrl(coverUrl?: string | null): Promise<string | null> {
  try {
    const bytes = await readLocalCover(coverUrl);
    if (!bytes) return null;
    // ImageResponse does not decode WebP reliably; normalize every cover first.
    return asDataUrl(await sharp(bytes).resize({ width: 700, withoutEnlargement: true }).png().toBuffer(), "image/png");
  } catch {
    return null;
  }
}

export async function createOpenGraphImage(props: Omit<OpenGraphTemplateProps, "backgroundUrl" | "logoUrl"> = {}): Promise<Response> {
  const [assets, backgroundUrl, coverUrl] = await Promise.all([
    brandAssets, getCardBackground(), getCoverDataUrl(props.coverUrl),
  ]);
  const image = new ImageResponse(
    <OpenGraphTemplate {...props} backgroundUrl={backgroundUrl} logoUrl={assets.logoUrl} coverUrl={coverUrl} />,
    { ...OG_SIZE, fonts: [
      { name: "Liberation Serif", data: assets.serifFont, weight: 400, style: "normal" },
      { name: "Geist", data: assets.sansFont, weight: 400, style: "normal" },
    ] },
  );

  const png = Buffer.from(await image.arrayBuffer());
  try {
    const optimized = await sharp(png).png({ palette: true, colours: 256, dither: 0.6, effort: 7 }).toBuffer();
    return new Response(new Uint8Array(optimized), { headers: { "Content-Type": "image/png" } });
  } catch {
    return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png" } });
  }
}

export async function createHomeOpenGraphImage(): Promise<Response> {
  const [assets, backgroundUrl] = await Promise.all([brandAssets, getHomeBackground()]);
  const image = new ImageResponse(
    <HomeOpenGraphTemplate backgroundUrl={backgroundUrl} logoUrl={assets.logoUrl} />,
    { ...OG_SIZE, fonts: [
      { name: "Liberation Serif", data: assets.serifFont, weight: 400, style: "normal" },
      { name: "Geist", data: assets.sansFont, weight: 400, style: "normal" },
    ] },
  );

  const png = Buffer.from(await image.arrayBuffer());
  try {
    const optimized = await sharp(png).png({ palette: true, colours: 256, dither: 0.6, effort: 7 }).toBuffer();
    return new Response(new Uint8Array(optimized), { headers: { "Content-Type": "image/png" } });
  } catch {
    return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png" } });
  }
}

export async function createCollectionOpenGraphImage(
  props: Omit<CollectionOpenGraphTemplateProps, "backgroundUrl" | "logoUrl">,
): Promise<Response> {
  const [assets, backgroundUrl, covers] = await Promise.all([
    brandAssets,
    getCardBackground(),
    Promise.all(props.coverUrls.slice(0, 3).map(getCoverDataUrl)),
  ]);
  const image = new ImageResponse(
    <CollectionOpenGraphTemplate {...props} backgroundUrl={backgroundUrl} logoUrl={assets.logoUrl} coverUrls={covers.filter((cover): cover is string => Boolean(cover))} />,
    { ...OG_SIZE, fonts: [
      { name: "Liberation Serif", data: assets.serifFont, weight: 400, style: "normal" },
      { name: "Geist", data: assets.sansFont, weight: 400, style: "normal" },
    ] },
  );

  const png = Buffer.from(await image.arrayBuffer());
  try {
    const optimized = await sharp(png).png({ palette: true, colours: 256, dither: 0.6, effort: 7 }).toBuffer();
    return new Response(new Uint8Array(optimized), { headers: { "Content-Type": "image/png" } });
  } catch {
    return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png" } });
  }
}
