// Single source for the legal pages (/privacy, /terms) and the consents that point at them.
// Bump a version whenever the text changes in substance: new sign-ups and inquiries record the
// version they agreed to (User.termsVersion / privacyVersion, Lead.privacyVersion).

export const PRIVACY_VERSION = "2026-12-11"; // owners only again: inquiries go to the business owner (after the 08.12 broker wording)
export const TERMS_VERSION = "2026-12-11"; // owners only again: listings are posted by the business owner
// The "פרסום בתשלום" chapter of the terms, recorded on each paid listing (Business.paidTermsVersion)
export const PAID_TERMS_VERSION = "2026-12-06";

/** Shown as "עודכן לאחרונה" on each page */
export const PRIVACY_UPDATED = "11.12.2026";
export const TERMS_UPDATED = "11.12.2026";
export const REFUND_POLICY_UPDATED = "16.11.2026";

export const LEGAL_DETAILS = {
  /** The company or licensed business that runs Ownit */
  entityName: "נדב פיין",
  entityId: "ע.מ. 213786254",
  address: "העצמאות 106, פתח תקווה",
  /** Also the address on the accessibility statement */
  privacyEmail: "help@ownit-il.com",
  siteUrl: "ownit-il.com",
} as const;
