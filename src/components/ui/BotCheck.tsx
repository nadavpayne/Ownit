"use client";

import { useEffect, useRef } from "react";

type Turnstile = {
  render: (el: HTMLElement, options: { sitekey: string; language?: string; appearance?: string }) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

let scriptLoading: Promise<void> | null = null;
function loadScript(): Promise<void> {
  scriptLoading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptLoading = null;
      reject(new Error("Turnstile failed to load"));
    };
    document.head.appendChild(script);
  });
  return scriptLoading;
}

/**
 * Cloudflare Turnstile widget (see lib/botCheck). Place it inside a <form>: it adds
 * a hidden "cf-turnstile-response" field the server action verifies. A token works
 * once, so the widget fetches a fresh one after every submit. Renders nothing when
 * the site key isn't set.
 */
export function BotCheck() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!SITE_KEY || !el) return;
    let widgetId: string | null = null;
    let cancelled = false;

    loadScript()
      .then(() => {
        if (cancelled || !window.turnstile) return;
        widgetId = window.turnstile.render(el, { sitekey: SITE_KEY, language: "he", appearance: "interaction-only" });
      })
      .catch(() => {});

    // After the submit handlers have read the form, swap in a fresh token
    const form = el.closest("form");
    const onSubmit = () => setTimeout(() => widgetId && window.turnstile?.reset(widgetId), 0);
    form?.addEventListener("submit", onSubmit);

    return () => {
      cancelled = true;
      form?.removeEventListener("submit", onSubmit);
      if (widgetId) window.turnstile?.remove(widgetId);
    };
  }, []);

  if (!SITE_KEY) return null;
  return <div ref={ref} />;
}
