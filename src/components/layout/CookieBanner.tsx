"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { clearAnalyticsCookies, GA_ID, saveConsent, useAnalyticsConsent, useConsentBannerOpen } from "@/lib/analyticsConsent";

/** Asks before Google Analytics may use cookies. Doesn't block the page; both answers carry equal weight. */
export function CookieBanner() {
  const open = useConsentBannerOpen();
  const consent = useAnalyticsConsent();
  const pathname = usePathname();

  // A visitor who declined has any leftover GA cookies removed
  useEffect(() => {
    if (consent === "denied") clearAnalyticsCookies();
  }, [consent]);

  if (!GA_ID || !open) return null;

  // Stays above the accessibility button, which the calculator's result bar and a listing's contact bar push up on phones
  const raised = pathname.startsWith("/calculator") || pathname.startsWith("/businesses/");
  const bottom = raised ? "bottom-36 lg:bottom-4" : "bottom-12 sm:bottom-4";

  return (
    <section
      aria-label="הסכמה לעוגיות"
      className={`fixed inset-x-3 ${bottom} z-40 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl sm:inset-x-auto sm:right-4 sm:w-[26rem]`}
    >
      <p className="text-sm text-slate-700">
        נשמח להשתמש בעוגיות של Google Analytics כדי להבין איך משתמשים באתר ולשפר אותו. הן יופעלו רק אם תאשרו.{" "}
        <Link href="/privacy#cookies" className="whitespace-nowrap font-semibold text-brand-700 underline">
          פרטים נוספים
        </Link>
      </p>
      <div className="mt-3 flex gap-2">
        <Button className="flex-1 py-2.5" onClick={() => saveConsent("granted")}>
          אישור
        </Button>
        <Button variant="outline" className="flex-1 py-2.5" onClick={() => saveConsent("denied")}>
          דחייה
        </Button>
      </div>
    </section>
  );
}
