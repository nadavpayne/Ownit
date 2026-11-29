import Script from "next/script";
import { GA_ID } from "@/lib/analyticsConfig";

/**
 * Google Analytics 4 on every page, under Consent Mode v2. The root layout sets every consent to denied
 * before this loads (CONSENT_BOOT_SCRIPT), so until a visitor accepts, GA sends only cookieless pings.
 * Only where NEXT_PUBLIC_GA_ID is set (production builds, APP_ENV=production), so dev and previews stay out of the numbers.
 * Route changes are counted by GA's own enhanced measurement. It stays off on /reset-password,
 * whose URL carries a live token.
 */
export function GoogleAnalytics() {
  if (!GA_ID) return null;

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
      <Script id="google-analytics" strategy="afterInteractive">
        {`if (location.pathname.startsWith("/reset-password")) window["ga-disable-${GA_ID}"] = true;
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag("js", new Date());
gtag("config", "${GA_ID}");`}
      </Script>
    </>
  );
}
