// The one way the site sends Meta Pixel events. The pixel itself (components/layout/MetaPixel) loads only
// after the visitor accepts cookies, so before that, and wherever NEXT_PUBLIC_META_PIXEL_ID is unset,
// these calls do nothing.

import { hasMarketingConsent, META_PIXEL_ID } from "@/lib/analyticsConsent";

/**
 * The standard events the site sends, and the only parameters each may carry: listing ids and
 * category names, never anything personal (name, phone, email, message text) or anything typed.
 * - ViewContent: a listing page was opened (BusinessViewCounter)
 * - Search: a search or filter on the business list; the typed text is not sent (BusinessSearch)
 * - AddToWishlist: a listing was saved to favorites (FavoriteButton, CardFavoriteHeart)
 * - Lead: a buyer's inquiry on a listing was received (InquiryForm)
 * - Contact: a click on Ownit's phone / WhatsApp, or a question sent from the FAQ (MetaPixel, AskQuestionForm)
 * - Subscribe: a saved search or a "עסק החלומות" alert (SaveSearchButton, DreamBusinessForm)
 * - CompleteRegistration: a new account was created, by email or by Google / Apple (RegisterForm, CompleteSignupForm)
 * - InitiateCheckout: a seller reached the plan and payment step (AddBusinessWizard)
 * - SubmitApplication: a seller sent a new business listing (AddBusinessWizard)
 */
export type MetaEventParams = {
  ViewContent: { content_ids: string[]; content_type: "product" };
  Search: Record<string, never>;
  AddToWishlist: { content_ids: string[]; content_type: "product" };
  Lead: { content_ids: string[]; content_type: "product" };
  Contact: Record<string, never>;
  Subscribe: Record<string, never>;
  CompleteRegistration: Record<string, never>;
  InitiateCheckout: Record<string, never>;
  SubmitApplication: Record<string, never>;
};
export type MetaEvent = keyof MetaEventParams;

// Events sent before Meta's script has loaded its config (e.g. a listing page's ViewContent on first
// render) wait here; flushPixelQueue sends them, after the first PageView, once the pixel is ready.
const QUEUE_KEY = "__ownitMetaQueue";

type Fbq = ((command: "track", name: string, params?: object) => void) & {
  instance?: { configsLoaded?: Record<string, boolean> };
};
type PixelWindow = Window & { fbq?: Fbq; [QUEUE_KEY]?: [string, object | undefined][] };

/** Meta's script has loaded and fetched this pixel's config, so a track call is sent right away. */
function pixelReady(w: PixelWindow): boolean {
  return Boolean(META_PIXEL_ID && w.fbq?.instance?.configsLoaded?.[META_PIXEL_ID]);
}

/**
 * Runs a pixel call while the page address has no search text (?q=…), then puts the address back.
 * Meta reads the address (location.href) as it sends, and the policy promises it never gets what was
 * typed. History.prototype.replaceState is the browser's own, so Next's router doesn't react.
 */
export function withoutSearchText(call: () => void) {
  const full = location.href;
  const clean = new URL(full);
  if (!clean.searchParams.has("q")) return call();
  clean.searchParams.delete("q");
  const replace = History.prototype.replaceState;
  const state = history.state;
  replace.call(history, state, "", clean.href);
  try {
    call();
  } finally {
    replace.call(history, state, "", full);
  }
}

function track(w: PixelWindow, name: string, params: object | undefined) {
  withoutSearchText(() => w.fbq?.("track", name, params));
}

/** Sends any event, or queues it until the pixel is ready. */
function send(name: string, params: object | undefined): boolean {
  if (typeof window === "undefined" || !META_PIXEL_ID || !hasMarketingConsent()) return false;
  // Never on /reset-password, whose URL carries a live token (the pixel isn't loaded there either),
  // and not for the team's own clicks in the admin
  if (location.pathname.startsWith("/reset-password") || location.pathname.startsWith("/admin")) return false;
  const w = window as PixelWindow;
  if (pixelReady(w)) track(w, name, params);
  else (w[QUEUE_KEY] ??= []).push([name, params]);
  return true;
}

/** A PageView (after a client-side navigation), through the same search-text guard as the events. */
export function trackMetaPageView() {
  send("PageView", undefined);
}

/**
 * Waits for the pixel to be ready, then sends the page's first PageView and everything queued before it.
 * Once per page load (the component can remount, e.g. after /reset-password); gives up after ~10 s if
 * Meta's script never loads (e.g. an ad blocker).
 */
export function flushPixelQueue(): () => void {
  const w = window as PixelWindow & { __ownitFirstPageView?: boolean };
  let tries = 0;
  const timer = setInterval(() => {
    if (!pixelReady(w) && ++tries < 100) return;
    clearInterval(timer);
    if (!pixelReady(w)) return;
    if (!w.__ownitFirstPageView) track(w, "PageView", undefined);
    w.__ownitFirstPageView = true;
    for (const [name, params] of w[QUEUE_KEY] ?? []) track(w, name, params);
    w[QUEUE_KEY] = [];
  }, 100);
  return () => clearInterval(timer);
}

/** Sends a Meta standard event, once the visitor has accepted cookies. */
export function trackMetaEvent<N extends MetaEvent>(name: N, ...params: MetaEventParams[N] extends Record<string, never> ? [] : [MetaEventParams[N]]) {
  send(name, params[0]);
}

/**
 * Same, for an event that is followed straight away by a full page load (window.location): gives the
 * request a moment to leave before the page is torn down. Resolves at once when nothing was sent.
 */
export function trackMetaEventBeforeLeaving<N extends MetaEvent>(
  name: N,
  ...params: MetaEventParams[N] extends Record<string, never> ? [] : [MetaEventParams[N]]
): Promise<void> {
  if (!send(name, params[0])) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, 300));
}
