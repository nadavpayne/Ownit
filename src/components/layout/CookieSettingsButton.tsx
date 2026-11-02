"use client";

import { GA_ID, reopenConsentBanner } from "@/lib/analyticsConsent";

/** Footer link that reopens the cookie banner, so a choice can be changed later. */
export function CookieSettingsButton({ className }: { className?: string }) {
  if (!GA_ID) return null;

  return (
    <button type="button" onClick={reopenConsentBanner} className={className}>
      הגדרות עוגיות
    </button>
  );
}
