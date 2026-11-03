import { useSyncExternalStore } from "react";
import { CONSENT_STORAGE_KEY as STORAGE_KEY, GA_ID } from "@/lib/analyticsConfig";

// Client components keep importing the ID from here
export { GA_ID };

export type AnalyticsConsent = "granted" | "denied";

type Gtag = (command: "consent", action: "update", settings: { analytics_storage: "granted" }) => void;

// undefined until the browser's storage has been read
let consent: AnalyticsConsent | null | undefined;
let reopened = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notify() {
  listeners.forEach((listener) => listener());
}

/** The visitor's saved choice, or null if they haven't made one. */
function getConsent(): AnalyticsConsent | null {
  if (consent === undefined) {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      consent = saved === "granted" || saved === "denied" ? saved : null;
    } catch {
      consent = null;
    }
  }
  return consent;
}

function isBannerOpen() {
  return getConsent() === null || reopened;
}

/** Removes GA's cookies from the site's domain and from this exact host. */
export function clearAnalyticsCookies() {
  const domain = location.hostname.replace(/^www\./, "");
  for (const cookie of document.cookie.split("; ")) {
    const name = cookie.split("=")[0];
    if (!name.startsWith("_ga")) continue;
    document.cookie = `${name}=; max-age=0; path=/`;
    document.cookie = `${name}=; max-age=0; path=/; domain=.${domain}`;
  }
}

/** The visitor's choice, live. Null on the server, so nothing analytics-related is prerendered. */
export function useAnalyticsConsent() {
  return useSyncExternalStore(subscribe, getConsent, () => null);
}

/** Whether the banner should show: no choice yet, or the visitor asked to change it. */
export function useConsentBannerOpen() {
  return useSyncExternalStore(subscribe, isBannerOpen, () => false);
}

/** Shows the banner again, so a choice can be changed at any time. */
export function reopenConsentBanner() {
  reopened = true;
  notify();
}

/**
 * Saves the visitor's choice and tells GA when it is granted. Withdrawing reloads the page, so GA starts
 * over from denied; its cookies are cleared after that (CookieBanner), since GA rewrites them on unload.
 */
export function saveConsent(choice: AnalyticsConsent) {
  const withdrawn = getConsent() === "granted" && choice === "denied";
  consent = choice;
  reopened = false;
  try {
    localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    // Storage blocked: the choice holds until the next page load
  }
  if (withdrawn) {
    location.reload();
    return;
  }
  // Only analytics: the banner asks about nothing else, so ad storage stays denied
  if (choice === "granted") (window as unknown as { gtag?: Gtag }).gtag?.("consent", "update", { analytics_storage: "granted" });
  notify();
}
