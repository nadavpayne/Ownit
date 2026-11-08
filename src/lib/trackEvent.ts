// The one way the site sends GA4 events. Consent Mode (analyticsConfig.ts) decides what GA may keep;
// this only sends when gtag is on the page, which is never in dev or previews (no GA_ID there).

/**
 * Every event and the only parameters it may carry. Nothing personal: no name, phone, email,
 * message text, or amounts the visitor typed. Adding a parameter means adding it here first.
 */
export type EventParams = {
  valuation_result: { category: string; has_profit: boolean; used_extra_questions: boolean };
  dream_business_signup: { category: string; city: string; price_range: string };
  generate_lead: { listing_id: number; category: string; city: string; verified_turnover: boolean };
  share: { method: "whatsapp" | "copy_link" | "native"; listing_id: number };
  listing_started: Record<string, never>;
  listing_submitted: Record<string, never>;
  // Add-business wizard funnel: one per step reached, so GA shows where people stop
  listing_step: { step_number: number; step_name: string; listing_type: string };
};

type Gtag = (command: "event", name: string, params: object) => void;

/** Sends a GA4 event, if gtag exists on this page. */
export function trackEvent<N extends keyof EventParams>(name: N, params: EventParams[N]) {
  if (typeof window === "undefined") return;
  const gtag = (window as unknown as { gtag?: Gtag }).gtag;
  if (typeof gtag === "function") gtag("event", name, params);
}
