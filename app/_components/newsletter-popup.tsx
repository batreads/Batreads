"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  isNewsletterPage, isNewsletterPaused, newsletterDelay, newsletterPauseUntil, newsletterCampaign, newsletterHref, pauseKey,
} from "@/lib/newsletter";
import "./newsletter-popup.css";

type Placement = "popup" | "footer";
let fallbackUntil = 0;

function track(action: "view" | "dismiss" | "click", placement: Placement, destination?: "read" | "subscribe") {
  // SiteNotices only initializes GA4 after consent on the production domain.
  const analytics = window as Window & { gtag?: (...args: unknown[]) => void };
  analytics.gtag?.("event", "newsletter_" + action, { placement, ...(destination && { destination, page_path: location.pathname }) });
}

function pause(action: "dismiss" | "click") {
  const until = newsletterPauseUntil(action, Date.now());
  try {
    localStorage.setItem(pauseKey, String(until));
  } catch {
    fallbackUntil = until;
  }
}

function paused() {
  try {
    return fallbackUntil > Date.now() || isNewsletterPaused(localStorage, Date.now());
  } catch {
    return fallbackUntil > Date.now();
  }
}

export function NewsletterLink({ placement, onFollow }: { placement: Placement; onFollow?: () => void }) {
  const path = usePathname();
  const trial = placement === "footer" && newsletterCampaign(path);

  function link(action: "read" | "subscribe", label: string, secondary = false) {
    return (
      <a className={secondary ? "newsletter-secondary" : "site-footer-newsletter-cta"}
        href={newsletterHref(path, placement, action)}
        target="_blank" rel="noopener noreferrer"
        aria-label={label + " (abre Substack en una pestaña nueva)"}
        onClick={() => {
          pause("click");
          onFollow?.();
          track("click", placement, action);
        }}>
        {label} <span aria-hidden="true">↗</span>
      </a>
    );
  }

  return <>
    {trial ? link("read", "Lee la última edición") : null}
    {link("subscribe", placement === "popup" ? "Quiero recibir recomendaciones" : "Suscríbete a la newsletter", Boolean(trial))}
  </>;
}

export function NewsletterPopup({ cookiesVisible }: { cookiesVisible: boolean }) {
  const pathname = usePathname();
  const visit = useRef({ path: "", returning: false });
  const shown = useRef(false);
  const [openOn, setOpenOn] = useState<string | null>(null);
  const visible = openOn === pathname && !cookiesVisible;

  useEffect(() => {
    setOpenOn(null);
    if (!isNewsletterPage(pathname) || shown.current || paused()) return;
    if (visit.current.path !== pathname) {
      visit.current = { path: pathname, returning: Boolean(visit.current.path) };
    }
    if (cookiesVisible) return;

    const { returning } = visit.current;
    const footer = document.querySelector(".site-footer");
    let timer: number;
    let elapsed = false;

    function check() {
      if (!elapsed || document.hidden) return;
      if (window.innerHeight < 450 || (footer && footer.getBoundingClientRect().top <= window.innerHeight)) {
        setOpenOn(null);
        return;
      }
      if (shown.current) return;
      const distance = document.documentElement.scrollHeight - window.innerHeight;
      if (!returning && window.scrollY < distance / 2) return;
      if (document.querySelector(".not-found-page, .site-header-mobile-menu") || paused()) return;
      shown.current = true;
      setOpenOn(pathname);
      track("view", "popup");
    }

    function startTimer() {
      window.clearTimeout(timer);
      if (document.hidden) return;
      if (elapsed) return check();
      timer = window.setTimeout(() => {
        elapsed = true;
        check();
      }, newsletterDelay(returning));
    }

    startTimer();
    document.addEventListener("visibilitychange", startTimer);
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", startTimer);
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, [pathname, cookiesVisible]);

  function dismiss() {
    pause("dismiss");
    setOpenOn(null);
    track("dismiss", "popup");
  }

  useEffect(() => {
    if (!visible) return;
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) dismiss();
    }
    function handleStorage(event: StorageEvent) {
      if (event.key === pauseKey && paused()) setOpenOn(null);
    }
    window.addEventListener("keydown", handleKey);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("keydown", handleKey);
      window.removeEventListener("storage", handleStorage);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <aside className="newsletter-popup" aria-labelledby="newsletter-popup-title">
      <button type="button" className="newsletter-popup-close" aria-label="Cerrar invitación a la newsletter" onClick={dismiss}>×</button>
      <p className="site-footer-newsletter-eyebrow">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <rect x="2" y="4" width="20" height="16" rx="3" />
          <path d="m3 6 9 7 9-7" />
        </svg>
        La carta de Batreads
      </p>
      <h2 id="newsletter-popup-title">¿Qué lees después?</h2>
      <p className="newsletter-popup-copy">
        Una carta al mes con dark romance y romantasy en español, joyas poco conocidas y reseñas sin spoilers.
      </p>
      <NewsletterLink placement="popup" onFollow={() => setOpenOn(null)} />
      <p className="newsletter-popup-note">La suscripción se completa en Substack.</p>
    </aside>
  );
}
