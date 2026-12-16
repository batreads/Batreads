import { Listing, listingMetadata } from "./listing";

export const revalidate = 21600;
export const metadata = listingMetadata();

export default function SagasPage() {
  return <Listing />;
}
