export const newsletterUrl = "https://batreads.substack.com/subscribe";
export const pauseKey = "batreads_newsletter_until";

export function isNewsletterPage(pathname: string) {
  return pathname === "/" || /^\/(historias|sagas|autoras|listas)(\/|$)/.test(pathname);
}

export function newsletterDelay(returning: boolean) {
  return returning ? 15_000 : 30_000;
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
