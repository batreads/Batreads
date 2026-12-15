import type { CatalogQuery } from "@/lib/catalog-params";
import { Listing, listingMetadata } from "../../listing";

type Props = { searchParams: Promise<CatalogQuery> };

export async function generateMetadata({ searchParams }: Props) {
  return listingMetadata(await searchParams);
}

export default async function HistoriasQueryPage({ searchParams }: Props) {
  return <Listing query={await searchParams} />;
}
