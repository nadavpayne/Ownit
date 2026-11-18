// The one way the site sends Meta Pixel events. The pixel itself (components/layout/MetaPixel) loads only
// after the visitor accepts cookies, so before that, and wherever NEXT_PUBLIC_META_PIXEL_ID is unset,
// these calls do nothing.

/**
 * The standard events the site sends. None carries parameters: nothing personal (name, phone, email,
 * message text) and nothing the visitor typed ever goes to Meta.
 * - Lead: a buyer's inquiry on a listing was received (InquiryForm)
 * - CompleteRegistration: a new account was created, by email or by Google / Apple (RegisterForm, CompleteSignupForm)
 * - SubmitApplication: a seller sent a new business listing (AddBusinessWizard)
 */
export type MetaEvent = "Lead" | "CompleteRegistration" | "SubmitApplication";

type Fbq = (command: "track", name: string) => void;

/** True only on pages where the pixel was loaded (consent given, /reset-password excluded). */
function getFbq(): Fbq | null {
  if (typeof window === "undefined") return null;
  const fbq = (window as unknown as { fbq?: Fbq }).fbq;
  return typeof fbq === "function" ? fbq : null;
}

/** Sends a Meta standard event, if the pixel is on this page. */
export function trackMetaEvent(name: MetaEvent) {
  getFbq()?.("track", name);
}

/**
 * Same, for an event that is followed straight away by a full page load (window.location): gives the
 * request a moment to leave before the page is torn down. Resolves at once when the pixel is off.
 */
export function trackMetaEventBeforeLeaving(name: MetaEvent, waitMs = 300): Promise<void> {
  const fbq = getFbq();
  if (!fbq) return Promise.resolve();
  fbq("track", name);
  return new Promise((resolve) => setTimeout(resolve, waitMs));
}
