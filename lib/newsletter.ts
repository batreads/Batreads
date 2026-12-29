export const newsletterHomeUrl = "https://batreads.substack.com/";
export const newsletterUrl = "https://batreads.substack.com/subscribe";
export const pauseKey = "batreads_newsletter_until";

export function isNewsletterPage(pathname: string) {
  return pathname === "/" || /^\/(historias|sagas|autoras|listas)(\/|$)/.test(pathname);
}

export function newsletterDelay(returning: boolean, quarterScrolled: boolean) {
  return returning ? 10_000 : quarterScrolled ? 15_000 : 25_000;
}

export function newsletterPauseUntil(action: "dismiss" | "click", now: number) {
  return now + (action === "click" ? 90 : 14) * 86_400_000;
}

export function isNewsletterPaused(storage: Storage, now: number) {
  const until = storage.getItem(pauseKey);
  if (until === null) return false;
  if (Number(until) > now) return true;
  storage.removeItem(pauseKey);
  return false;
}

const newsletterTrials = new Map([
  ["/historias/bellos-villanos-eva-ashwood", "bellos_villanos"],
  ["/sagas/herederas-de-la-mafia", "herederas_mafia"],
]);

export function newsletterCampaign(path: string) {
  return newsletterTrials.get(path);
}

export function newsletterHref(path: string, placement: "popup" | "footer", action: "read" | "subscribe") {
  const campaign = newsletterCampaign(path);
  if (!campaign) return newsletterUrl;
  const query = new URLSearchParams({
    utm_source: "batreads",
    utm_medium: "referral",
    utm_campaign: campaign,
    utm_content: placement + "_" + action,
  });
  return (action === "read" ? "/newsletter/ultima" : newsletterUrl) + "?" + query;
}

export function latestEdition(feed: string, campaign: string | null) {
  const post = feed.match(/<item>\s*[\s\S]*?<link>(https:\/\/batreads\.substack\.com\/p\/[a-zA-Z0-9_-]+)<\/link>/)?.[1];
  const destination = new URL(post ?? "https://batreads.substack.com/archive");
  for (const [path, name] of newsletterTrials) {
    if (name === campaign) destination.search = newsletterHref(path, "footer", "read").split("?")[1];
  }
  return destination;
}
