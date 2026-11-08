import Link from "next/link";

/** A slim home-page strip under the newest listings: visitors who found nothing leave a dream-business alert. */
export function DreamAlertStrip() {
  return (
    // No bottom padding: the next section's own top padding is the gap
    <section className="mx-auto max-w-6xl px-4">
      <Link
        href="/dream-business"
        className="flex items-center gap-3 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 transition-colors hover:bg-brand-100"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
            <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
            <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
          </svg>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold text-slate-900">לא מצאתם עסק מתאים?</span>
          <span className="block text-xs text-slate-600">נעדכן אתכם במייל כשיעלה אחד</span>
        </span>
        <span className="shrink-0 rounded-xl bg-brand-600 px-3 py-2 text-xs font-semibold text-white sm:px-4 sm:text-sm">
          קבלו התראה
        </span>
      </Link>
    </section>
  );
}
