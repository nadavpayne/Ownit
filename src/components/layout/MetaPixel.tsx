"use client";

import { Suspense, useEffect, useRef } from "react";
import Script from "next/script";
import { usePathname, useSearchParams } from "next/navigation";
import { META_PIXEL_ID, useMarketingConsent } from "@/lib/analyticsConsent";

// Like GA, the pixel stays off on /reset-password, whose URL carries a live token
const EXCLUDED_PATH = "/reset-password";

/**
 * Meta (Facebook) Pixel on every page, loaded only once the visitor has accepted cookies on the banner
 * that names it (useMarketingConsent). Before that, nothing from Meta is requested and no _fbp cookie
 * is set. The base code sends the first PageView; RoutePageViews sends one per client-side navigation.
 * Conversion events go through lib/metaPixel. Only where NEXT_PUBLIC_META_PIXEL_ID is set.
 */
export function MetaPixel() {
  const consented = useMarketingConsent();
  const pathname = usePathname();

  if (!META_PIXEL_ID || !consented) return null;
  // Not loaded on this page; RoutePageViews picks up once the visitor navigates elsewhere after a full load
  if (pathname.startsWith(EXCLUDED_PATH)) return null;

  return (
    <>
      <Script id="meta-pixel" strategy="afterInteractive">
        {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init', ${JSON.stringify(META_PIXEL_ID)});
fbq('track', 'PageView');`}
      </Script>
      {/* Meta's no-JavaScript fallback. Consent can only be given with JavaScript, so it is only ever rendered after it */}
      <noscript>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          height="1"
          width="1"
          style={{ display: "none" }}
          alt=""
          src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`}
        />
      </noscript>
      <Suspense fallback={null}>
        <RoutePageViews />
      </Suspense>
    </>
  );
}

/** A PageView for every client-side route change (the base code already counted the page it loaded on). */
function RoutePageViews() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const url = `${pathname}?${searchParams.toString()}`;
  const lastUrl = useRef(url);

  useEffect(() => {
    if (lastUrl.current === url) return;
    lastUrl.current = url;
    if (pathname.startsWith(EXCLUDED_PATH)) return;
    const fbq = (window as unknown as { fbq?: (command: "track", name: "PageView") => void }).fbq;
    fbq?.("track", "PageView");
  }, [url, pathname]);

  return null;
}
