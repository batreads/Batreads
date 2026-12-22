import { latestEdition } from "@/lib/newsletter";

export async function GET(request: Request) {
  const campaign = new URL(request.url).searchParams.get("utm_campaign");
  let feed = "";
  try {
    const response = await fetch("https://batreads.substack.com/feed", {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(3500),
    });
    if (response.ok) feed = await response.text();
  } catch {
    // When Substack is slow, send readers to the archive instead.
  }
  return Response.redirect(latestEdition(feed, campaign), 307);
}
