import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SeoContent } from "../../_components/seo-content";
import { getAuthors, getSagas, getSeoPageBySlug, getSeoPages, getStories } from "@/lib/notion";
import { brandedTitle, seoPageDescription, sharingImage, socialImage, websiteOpenGraph } from "@/lib/seo-metadata";

export const revalidate = 21600;

type PageProps = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getSeoPages()).filter((page) => page.section === "listas").map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const page = await getSeoPageBySlug((await params).slug);
  if (!page || page.section !== "listas") return { title: "Lista no encontrada · Batreads" };
  const title = brandedTitle(page.title);
  const description = seoPageDescription(page);
  const images = [sharingImage(page.ogImageUrl, page.heading || page.title) ?? socialImage];
  return {
    title, description,
    alternates: { canonical: page.path },
    openGraph: { ...websiteOpenGraph(page.path), title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default async function ListaPage({
  params,
}: PageProps) {
  const { slug } = await params;
  const page = await getSeoPageBySlug(slug);
  if (!page || page.section !== "listas") notFound();
  const [stories, authors, sagas] = await Promise.all([getStories(), getAuthors(), getSagas()]);

  return <SeoContent page={page} stories={stories} authors={authors} sagas={sagas} />;
}
