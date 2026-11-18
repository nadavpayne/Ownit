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
 * Purchase (a package paid) is sent by the server instead: lib/metaConversions.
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

type Fbq = (command: "track", name: string, params?: object) => void;

// Events sent in the moment between consent and fbevents' base code running (e.g. a listing page's
// ViewContent on first render); the base code flushes them right after its own PageView.
const QUEUE_KEY = "__ownitMetaQueue";

function send(name: MetaEvent, params: object | undefined): boolean {
  if (typeof window === "undefined" || !META_PIXEL_ID || !hasMarketingConsent()) return false;
  // Never on /reset-password, whose URL carries a live token (the pixel isn't loaded there either),
  // and not for the team's own clicks in the admin
  if (location.pathname.startsWith("/reset-password") || location.pathname.startsWith("/admin")) return false;
  const w = window as unknown as { fbq?: Fbq; [QUEUE_KEY]?: [string, object | undefined][] };
  if (typeof w.fbq === "function") w.fbq("track", name, params);
  else (w[QUEUE_KEY] ??= []).push([name, params]);
  return true;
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

/**
 * Adds Meta's browser ids (_fbp / _fbc cookies) to a form, only when the visitor accepted cookies.
 * The add-business order sends them, so the server can report the payment later (lib/metaConversions).
 */
export function appendMetaBrowserIds(formData: FormData): void {
  if (typeof document === "undefined" || !META_PIXEL_ID || !hasMarketingConsent()) return;
  for (const cookie of document.cookie.split("; ")) {
    const [name, value] = [cookie.slice(0, cookie.indexOf("=")), cookie.slice(cookie.indexOf("=") + 1)];
    if (name === "_fbp") formData.set("meta_fbp", value);
    if (name === "_fbc") formData.set("meta_fbc", value);
  }
}

/** The base code's last line: sends whatever was queued before fbq existed. */
export const META_QUEUE_FLUSH = `(window.${QUEUE_KEY}||[]).forEach(function(e){fbq('track',e[0],e[1]);});window.${QUEUE_KEY}=[];`;
