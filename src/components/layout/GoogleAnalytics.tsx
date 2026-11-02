"use client";

import Script from "next/script";
import { useEffect } from "react";
import { clearAnalyticsCookies, GA_ID, useAnalyticsConsent } from "@/lib/analyticsConsent";

/**
 * Google Analytics 4. Nothing loads until the visitor accepts in the cookie banner, and only where
 * NEXT_PUBLIC_GA_ID is set (Vercel Production), so dev and previews stay out of the numbers.
 * Route changes are counted by GA's own enhanced measurement. It stays off on /reset-password,
 * whose URL carries a live token. A visitor who declined has any leftover GA cookies removed.
 */
export function GoogleAnalytics() {
  const consent = useAnalyticsConsent();

  useEffect(() => {
    if (consent === "denied") clearAnalyticsCookies();
  }, [consent]);

  if (!GA_ID || consent !== "granted") return null;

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
