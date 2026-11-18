"use client";

import { CONSENT_NEEDED, reopenConsentBanner } from "@/lib/analyticsConsent";

/** Footer link that reopens the cookie banner, so a choice can be changed later. */
export function CookieSettingsButton({ className }: { className?: string }) {
  if (!CONSENT_NEEDED) return null;

  return (
    <button type="button" onClick={reopenConsentBanner} className={className}>
      הגדרות עוגיות
    </button>
  );
}
