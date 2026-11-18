import { useSyncExternalStore } from "react";
import {
  CONSENT_NEEDED,
  CONSENT_STORAGE_KEY as STORAGE_KEY,
  CONSENT_VERSION,
  CONSENT_VERSION_KEY,
  GA_ID,
  META_PIXEL_ID,
} from "@/lib/analyticsConfig";

// Client components keep importing these from here
export { CONSENT_NEEDED, GA_ID, META_PIXEL_ID };

export type AnalyticsConsent = "granted" | "denied";

type Gtag = (command: "consent", action: "update", settings: { analytics_storage: "granted" }) => void;

// undefined until the browser's storage has been read
let consent: AnalyticsConsent | null | undefined;
// Whether the saved choice answered the current banner text (the one that names the Meta Pixel)
let consentCurrent = false;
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
      consentCurrent = localStorage.getItem(CONSENT_VERSION_KEY) === CONSENT_VERSION;
    } catch {
      consent = null;
    }
  }
  return consent;
}

/** Accepted on the banner that names the pixel: only then may Meta's cookies and requests run. */
function getMarketingConsent(): boolean {
  return getConsent() === "granted" && consentCurrent;
}

function isBannerOpen() {
  const choice = getConsent();
  // Someone who accepted the GA-only text is asked again once the pixel is on; a decline stands
  const outdated = Boolean(META_PIXEL_ID) && choice === "granted" && !consentCurrent;
  return choice === null || reopened || outdated;
}

/** Removes GA's and Meta's cookies (_ga*, _fbp, _fbc) from the site's domain and from this exact host. */
export function clearAnalyticsCookies() {
  const domain = location.hostname.replace(/^www\./, "");
  for (const cookie of document.cookie.split("; ")) {
    const name = cookie.split("=")[0];
    if (!name.startsWith("_ga") && name !== "_fbp" && name !== "_fbc") continue;
    document.cookie = `${name}=; max-age=0; path=/`;
    document.cookie = `${name}=; max-age=0; path=/; domain=.${domain}`;
  }
}

/** The visitor's choice, live. Null on the server, so nothing analytics-related is prerendered. */
export function useAnalyticsConsent() {
  return useSyncExternalStore(subscribe, getConsent, () => null);
}

/** Whether Meta events may be sent right now (outside React). */
export function hasMarketingConsent(): boolean {
  return getMarketingConsent();
}

/** Whether the Meta Pixel may load, live. False on the server. */
export function useMarketingConsent() {
  return useSyncExternalStore(subscribe, getMarketingConsent, () => false);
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
 * Saves the visitor's choice and tells GA when it is granted; the Meta Pixel (MetaPixel) loads on its own
 * once granted. Withdrawing reloads the page, so GA starts over from denied and the pixel isn't loaded;
 * their cookies are cleared after that (CookieBanner), since GA rewrites them on unload.
 */
export function saveConsent(choice: AnalyticsConsent) {
  const withdrawn = getConsent() === "granted" && choice === "denied";
  consent = choice;
  consentCurrent = true;
  reopened = false;
  try {
    localStorage.setItem(STORAGE_KEY, choice);
    localStorage.setItem(CONSENT_VERSION_KEY, CONSENT_VERSION);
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
