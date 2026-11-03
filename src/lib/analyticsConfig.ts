// Plain GA settings with no React in them, so server components (the root layout, GoogleAnalytics)
// can import them. The browser-side consent state lives in analyticsConsent.ts.

/** GA's measurement ID. Without it GA, the consent banner and its footer link are all off. */
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

/** Where the visitor's cookie choice is kept in the browser. */
export const CONSENT_STORAGE_KEY = "ownit-analytics-consent";

/**
 * Google Consent Mode v2, run before gtag.js loads (root layout, beforeInteractive): everything starts
 * denied, so GA only sends cookieless pings; a visitor who accepted before gets analytics back at once.
 */
export const CONSENT_BOOT_SCRIPT = `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag("consent", "default", { analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
try { if (localStorage.getItem(${JSON.stringify(CONSENT_STORAGE_KEY)}) === "granted") gtag("consent", "update", { analytics_storage: "granted" }); } catch (e) {}`;
