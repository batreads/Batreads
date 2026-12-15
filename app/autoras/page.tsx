import { Listing, listingMetadata } from "./listing";

export const revalidate = 14400;
export const metadata = listingMetadata();

export default function AutorasPage() {
  return <Listing />;
}
