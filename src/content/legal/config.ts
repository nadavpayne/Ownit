// Single source for the legal pages (/privacy, /terms) and the consents that point at them.
// Bump a version whenever the text changes in substance: new sign-ups and inquiries record the
// version they agreed to (User.termsVersion / privacyVersion, Lead.privacyVersion).

export const PRIVACY_VERSION = "2026-11-29"; // Cloudflare instead of Vercel (hosting), no Vercel Web Analytics, Supabase in Frankfurt
export const TERMS_VERSION = "2026-11-16.2"; // .2: up to 4 installments
// The "פרסום בתשלום" chapter of the terms, recorded on each paid listing (Business.paidTermsVersion)
export const PAID_TERMS_VERSION = "2026-11-16.2";

/** Shown as "עודכן לאחרונה" on each page */
export const PRIVACY_UPDATED = "29.11.2026";
export const TERMS_UPDATED = "16.11.2026";
export const REFUND_POLICY_UPDATED = "16.11.2026";

export const LEGAL_DETAILS = {
  /** The company or licensed business that runs Ownit */
  entityName: "נדב פיין",
  entityId: "ע.מ. 213786254",
  address: "העצמאות 106, פתח תקווה",
  /** Also the address on the accessibility statement */
  privacyEmail: "help@ownit-il.com",
  phone: "053-532-2209",
  siteUrl: "ownit-il.com",
} as const;
