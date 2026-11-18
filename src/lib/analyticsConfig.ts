// Plain GA settings with no React in them, so server components (the root layout, GoogleAnalytics)
// can import them. The browser-side consent state lives in analyticsConsent.ts.

/** GA's measurement ID. Without it GA, the consent banner and its footer link are all off. */
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

/** Meta (Facebook) Pixel ID. Without it the pixel is off and the banner asks only about GA. */
export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;

/** Whether there is anything for the cookie banner to ask about. */
export const CONSENT_NEEDED = Boolean(GA_ID || META_PIXEL_ID);

/** Where the visitor's cookie choice is kept in the browser. */
export const CONSENT_STORAGE_KEY = "ownit-analytics-consent";

/**
 * Which banner text the saved choice answered. "2" added the Meta Pixel (marketing), so an "accept"
 * given to the GA-only text (no version saved) doesn't count for the pixel and the banner asks again.
 */
export const CONSENT_VERSION_KEY = "ownit-consent-version";
export const CONSENT_VERSION = "2";

/**
 * Google Consent Mode v2, run before gtag.js loads (root layout, beforeInteractive): everything starts
 * denied, so GA only sends cookieless pings; a visitor who accepted before gets analytics back at once.
 */
export const CONSENT_BOOT_SCRIPT = `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag("consent", "default", { analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
try { if (localStorage.getItem(${JSON.stringify(CONSENT_STORAGE_KEY)}) === "granted") gtag("consent", "update", { analytics_storage: "granted" }); } catch (e) {}`;
