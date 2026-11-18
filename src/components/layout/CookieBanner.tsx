"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { clearAnalyticsCookies, CONSENT_NEEDED, META_PIXEL_ID, saveConsent, useAnalyticsConsent, useConsentBannerOpen } from "@/lib/analyticsConsent";

/** Asks before Google Analytics and the Meta Pixel may use cookies. Doesn't block the page; both answers carry equal weight. */
export function CookieBanner() {
  const open = useConsentBannerOpen();
  const consent = useAnalyticsConsent();
  const pathname = usePathname();

  // A visitor who declined has any leftover GA / Meta cookies removed
  useEffect(() => {
    if (consent === "denied") clearAnalyticsCookies();
  }, [consent]);

  if (!CONSENT_NEEDED || !open) return null;

  // Stays above the accessibility button, which the calculator's result bar and a listing's contact bar push up on phones
  const raised = pathname.startsWith("/calculator") || pathname.startsWith("/businesses/");
  const bottom = raised ? "bottom-36 lg:bottom-4" : "bottom-12 sm:bottom-4";

  return (
    <section
      aria-label="הסכמה לעוגיות"
      className={`fixed inset-x-3 ${bottom} z-40 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl sm:inset-x-auto sm:right-4 sm:w-[26rem]`}
    >
      <p className="text-sm text-slate-700">
        {META_PIXEL_ID
          ? "נשמח להשתמש בעוגיות של Google Analytics ושל Meta (פיקסל פייסבוק) כדי להבין איך משתמשים באתר, לשפר אותו ולמדוד את הפרסום שלנו בפייסבוק ובאינסטגרם. הן יופעלו רק אם תאשרו."
          : "נשמח להשתמש בעוגיות של Google Analytics כדי להבין איך משתמשים באתר ולשפר אותו. הן יופעלו רק אם תאשרו."}{" "}
        <Link href="/privacy#cookies" className="whitespace-nowrap font-semibold text-brand-700 underline">
          פרטים נוספים
        </Link>
      </p>
      {/* Big, bold tap targets (min 52px) on phones and desktop; decline keeps a strong border so both answers weigh the same */}
      <div className="mt-4 flex gap-3">
        <Button className="min-h-13 flex-1 text-lg! font-bold! shadow-md" onClick={() => saveConsent("granted")}>
          אישור
        </Button>
        <Button
          variant="outline"
          className="min-h-13 flex-1 border-2! border-navy-700! text-lg! font-bold! text-navy-700!"
          onClick={() => saveConsent("denied")}
        >
          דחייה
        </Button>
      </div>
    </section>
  );
}
