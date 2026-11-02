// Single source for the legal pages (/privacy, /terms) and the consents that point at them.
// Bump a version whenever the text changes in substance: new sign-ups and inquiries record the
// version they agreed to (User.termsVersion / privacyVersion, Lead.privacyVersion).
// Anything in [square brackets] is a placeholder still to be filled in.

export const PRIVACY_VERSION = "2026-11-02";
export const TERMS_VERSION = "2026-10";

/** Shown as "עודכן לאחרונה" on each page */
export const PRIVACY_UPDATED = "02.11.2026";
export const TERMS_UPDATED = "15.10.2026";

export const LEGAL_DETAILS = {
  /** The company or licensed business that runs Ownit */
  entityName: "[שם הישות המשפטית]",
  entityId: "[ח.פ / ע.מ]",
  address: "[כתובת]",
  /** Also the address on the accessibility statement */
  privacyEmail: "help@ownit-il.com",
  phone: "053-532-2209",
  siteUrl: "ownit-il.com",
} as const;
