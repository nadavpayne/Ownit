"use client";

import { useEffect } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { META_PIXEL_ID, useMarketingConsent } from "@/lib/analyticsConsent";
import { flushPixelQueue, trackMetaEvent } from "@/lib/metaPixel";
import { guardMetaHistory, guardMetaPopstate } from "@/lib/metaPixelHistory";

// Like GA, the pixel stays off on /reset-password, whose URL carries a live token
const EXCLUDED_PATH = "/reset-password";

/**
 * Meta (Facebook) Pixel on every page, loaded only once the visitor has accepted cookies on the banner
 * that names it (useMarketingConsent). Before that, nothing from Meta is requested and no _fbp cookie
 * is set. FirstPageView sends the first PageView once Meta's script is ready; Meta's script itself sends one
 * per client-side navigation (it drops any other PageView), seeing the address without the typed search
 * text (lib/metaPixelHistory). Its other automatic events (autoConfig) are off.
 * Conversion events go through lib/metaPixel; ContactClicks sends Contact for Ownit's phone / WhatsApp links. Only where NEXT_PUBLIC_META_PIXEL_ID is set.
 */
export function MetaPixel() {
  const consented = useMarketingConsent();
  const pathname = usePathname();

  if (!META_PIXEL_ID || !consented) return null;
  // Not loaded on this page; the pixel loads once the visitor navigates elsewhere
  if (pathname.startsWith(EXCLUDED_PATH)) return null;

  return (
    <>
      <PixelGuards />
      <Script id="meta-pixel" strategy="afterInteractive">
        {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('set', 'autoConfig', false, ${JSON.stringify(META_PIXEL_ID)});
fbq('init', ${JSON.stringify(META_PIXEL_ID)});`}
      </Script>
      <FirstPageView />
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
      <ContactClicks />
    </>
  );
}

/** Before Meta's script loads (this effect runs before the Script's): its history hooks will see no search text. */
function PixelGuards() {
  useEffect(() => {
    guardMetaPopstate();
    guardMetaHistory();
  }, []);
  return null;
}

/** The page's first PageView, and the events queued before it, once Meta's script has loaded its config. */
function FirstPageView() {
  useEffect(() => flushPixelQueue(), []);
  return null;
}

/**
 * Contact for a click on a phone link or a WhatsApp chat with Ownit (footer, about, legal pages).
 * Not the listing's "share on WhatsApp" link (wa.me/?text=…), which opens a chat with nobody in particular.
 */
function ContactClicks() {
  useEffect(() => {
    function onClick(e: MouseEvent) {
      const link = (e.target as Element | null)?.closest?.("a[href]");
      const href = link?.getAttribute("href") ?? "";
      if (href.startsWith("tel:") || /^https:\/\/wa\.me\/\d/.test(href)) trackMetaEvent("Contact");
    }
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  return null;
}
