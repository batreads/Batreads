"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  isNewsletterPage, isNewsletterPaused, newsletterDelay, newsletterHomeUrl, newsletterPauseUntil, pauseKey,
} from "@/lib/newsletter";
import "./newsletter-popup.css";

type Placement = "popup" | "banner";
let fallbackUntil = 0;

type Channel = "newsletter" | "whatsapp";

function track(event: string, placement: Placement, first?: Channel) {
  const analytics = window as Window & { gtag?: (...args: unknown[]) => void };
  if (!analytics.gtag) return false;
  analytics.gtag("event", event, { placement, first_channel: first, page_path: location.pathname });
  return true;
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

const channels = {
  newsletter: {
    href: newsletterHomeUrl,
    action: "Descubrir la newsletter", banner: "Newsletter mensual", frequency: "Primer jueves del mes.",
  },
  whatsapp: {
    href: "https://whatsapp.com/channel/0029VbAETnK002TH8fjVYq2i",
    action: "Seguir en WhatsApp", banner: "Canal de WhatsApp", frequency: "Dos publicaciones semanales.",
  },
} as const;

let initialChannel: Channel | undefined;
export function FollowOptions({ placement, onFollow }: { placement: Placement; onFollow?: () => void }) {
  const path = usePathname();
  const popup = placement === "popup";
  const container = useRef<HTMLDivElement>(null);
  const [first, setFirst] = useState<Channel>();
  useEffect(() => {
    initialChannel ??= Math.random() < 0.5 ? "newsletter" : "whatsapp";
    setFirst(initialChannel);
  }, []);

  useEffect(() => {
    const module = container.current?.parentElement;
    if (!module || !first) return;
    let visible = false;
    let recorded = false;
    function report() {
      if (visible && !document.hidden && !recorded) {
        recorded = track("follow_impression", placement, first);
      }
    }
    const observer = new IntersectionObserver(entries => {
      visible = entries[entries.length - 1].intersectionRatio >= 0.5;
      report();
    }, { threshold: 0.5 });
    observer.observe(module);
    document.addEventListener("visibilitychange", report);
    window.addEventListener("batreads:analytics-ready", report);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", report);
      window.removeEventListener("batreads:analytics-ready", report);
    };
  }, [path, first, placement]);

  const order: Channel[] = first === "whatsapp" ? ["whatsapp", "newsletter"] : ["newsletter", "whatsapp"];
  return (
    <div className="follow-options" ref={container}>
      {order.map(channel => {
        const option = channels[channel];
        return (
          <div className="follow-option" key={channel}>
            <a className="site-footer-newsletter-cta" href={option.href} target="_blank" rel="noopener noreferrer"
              onClick={() => {
                pause("click");
                track(channel + "_click", placement, order[0]);
                onFollow?.();
              }}>
              <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                {channel === "newsletter"
                  ? <><rect x="2" y="4" width="20" height="16" rx="3" /><path d="m3 6 9 7 9-7" /></>
                  : <><path d="M21 11.5a9 9 0 0 1-13 8L3 21l1.5-5A9 9 0 1 1 21 11.5Z" /><path d="M8 10h8m-8 4h5" /></>}
              </svg>
              {popup ? option.action : option.banner}
              {!popup && <span aria-hidden="true">↗</span>}
            </a>
            <small>{option.frequency}</small>
          </div>
        );
      })}
    </div>
  );
}

const sessionKey = "batreads_follow_session";
let fallbackSession: string | null = null;

function readSession() {
  try {
    return sessionStorage.getItem(sessionKey) ?? fallbackSession;
  } catch {
    return fallbackSession;
  }
}

function saveSession(value: string) {
  fallbackSession = value;
  try {
    sessionStorage.setItem(sessionKey, value);
  } catch {
    // Keep the in-memory state when storage is disabled.
  }
}

export function NewsletterPopup({ cookiesVisible }: { cookiesVisible: boolean }) {
  const pathname = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const visible = openOn === pathname && !cookiesVisible;

  useEffect(() => {
    setOpenOn(null);
    if (!isNewsletterPage(pathname) || paused() || document.querySelector(".not-found-page")) return;
    // Keep the first path across reloads until a different eligible page is visited.
    const session = readSession();
    if (session === "shown") return;
    const returning = session !== null && session !== pathname;
    saveSession(returning ? "returning" : pathname);
    if (cookiesVisible) return;

    let shown = false;
    let accumulated = 0;
    let started = document.hidden ? null : performance.now();
    let timer: number | undefined;
    let menuObserver: MutationObserver | undefined;

    function check() {
      if (started === null || document.hidden) return;
      const elapsed = accumulated + performance.now() - started;
      if (elapsed < newsletterDelay(returning, true)) return;
      if (!shown && elapsed < newsletterDelay(returning, false)) {
        const distance = document.documentElement.scrollHeight - window.innerHeight;
        if (distance <= 0 || window.scrollY < distance / 4) return;
      }

      const footer = document.querySelector(".site-footer");
      if (window.innerHeight < 450 || (footer && footer.getBoundingClientRect().top <= window.innerHeight)) {
        setOpenOn(null);
        return;
      }
      if (shown || document.querySelector(".not-found-page") || paused()) return;
      const menu = document.querySelector(".site-header-mobile-menu");
      if (menu?.parentElement) {
        menuObserver ??= new MutationObserver(check);
        menuObserver.observe(menu.parentElement, { childList: true });
        return;
      }
      menuObserver?.disconnect();
      window.clearTimeout(timer);
      shown = true;
      saveSession("shown");
      setOpenOn(pathname);
    }

    function schedule() {
      if (started === null || shown) return;
      const elapsed = accumulated + performance.now() - started;
      const early = newsletterDelay(returning, true);
      const next = elapsed < early ? early : newsletterDelay(returning, false);
      if (elapsed < next) timer = window.setTimeout(schedule, Math.ceil(next - elapsed));
      check();
    }

    function onVisibilityChange() {
      window.clearTimeout(timer);
      const now = performance.now();
      if (started !== null) accumulated += now - started;
      started = document.hidden ? null : now;
      if (shown) check();
      else schedule();
    }

    schedule();
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      window.clearTimeout(timer);
      menuObserver?.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, [pathname, cookiesVisible]);

  function dismiss() {
    pause("dismiss");
    setOpenOn(null);
    track("newsletter_dismiss", "popup");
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
      <button type="button" className="newsletter-popup-close" aria-label="Cerrar invitación" onClick={dismiss}>×</button>
      <p className="site-footer-newsletter-eyebrow">Elige cómo seguir Batreads</p>
      <h2 id="newsletter-popup-title">Tu próxima obsesión te espera.</h2>
      <p className="newsletter-popup-copy">Recibe recomendaciones, novedades y gemas ocultas en el formato que prefieras.</p>
      <FollowOptions placement="popup" onFollow={() => setOpenOn(null)} />
      <button type="button" className="newsletter-popup-note" onClick={dismiss}>Ahora no</button>
    </aside>
  );
}
