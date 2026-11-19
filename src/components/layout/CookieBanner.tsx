"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { clearAnalyticsCookies, CONSENT_NEEDED, META_PIXEL_ID, saveConsent, useAnalyticsConsent, useConsentBannerOpen } from "@/lib/analyticsConsent";

/** Publishes the bar's height as --cookie-bar-h on <html> while it's on screen, so the accessibility button and the page's end sit above it. */
function publishBarHeight(bar: HTMLElement | null) {
  if (!bar) return;
  const root = document.documentElement;
  const publish = () => root.style.setProperty("--cookie-bar-h", `${bar.offsetHeight}px`);
  publish();
  const observer = new ResizeObserver(publish);
  observer.observe(bar);
  return () => {
    observer.disconnect();
    root.style.removeProperty("--cookie-bar-h");
  };
}

/** Asks before Google Analytics and the Meta Pixel may use cookies. Doesn't block the page; both answers carry equal weight. */
export function CookieBanner() {
  const open = useConsentBannerOpen();
  const consent = useAnalyticsConsent();

  // A visitor who declined has any leftover GA / Meta cookies removed
  useEffect(() => {
    if (consent === "denied") clearAnalyticsCookies();
  }, [consent]);

  if (!CONSENT_NEEDED || !open) return null;

  return (
    <section
      ref={publishBarHeight}
      aria-label="הסכמה לעוגיות"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-[0_-6px_20px_rgb(15_23_42/0.1)]"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-3 lg:flex-row lg:items-center lg:gap-8">
        <p className="text-sm text-slate-700 lg:flex-1 lg:text-base">
          {META_PIXEL_ID
            ? "נשמח להשתמש בעוגיות של Google Analytics ושל Meta (פיקסל פייסבוק) כדי להבין איך משתמשים באתר, לשפר אותו ולמדוד את הפרסום שלנו בפייסבוק ובאינסטגרם. הן יופעלו רק אם תאשרו."
            : "נשמח להשתמש בעוגיות של Google Analytics כדי להבין איך משתמשים באתר ולשפר אותו. הן יופעלו רק אם תאשרו."}{" "}
          <Link href="/privacy#cookies" className="whitespace-nowrap font-semibold text-brand-700 underline">
            פרטים נוספים
          </Link>
        </p>
        {/* Stacked full-width on phones, side by side from tablet up; decline keeps a strong border so both answers weigh the same */}
        <div className="flex flex-col gap-2 sm:flex-row lg:shrink-0">
          <Button className="h-14 w-full text-lg! font-bold! shadow-md sm:flex-1 lg:w-40 lg:flex-none" onClick={() => saveConsent("granted")}>
            אישור
          </Button>
          <Button
            variant="outline"
            className="h-14 w-full border-2! border-navy-700! text-lg! font-bold! text-navy-700! sm:flex-1 lg:w-40 lg:flex-none"
            onClick={() => saveConsent("denied")}
          >
            דחייה
          </Button>
        </div>
      </div>
    </section>
  );
}
