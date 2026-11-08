import Link from "next/link";

/**
 * Shown inside the results list: a visitor who hasn't found a match can leave a dream-business
 * alert, or take the business-match quiz, instead of leaving.
 */
export function AlertPromptCard() {
  return (
    <div className="col-span-full flex flex-col items-start gap-3 rounded-2xl border-2 border-dashed border-brand-300 bg-brand-50 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
            <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
            <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
          </svg>
        </span>
        <div>
          <p className="text-lg font-bold text-slate-900">לא מצאתם את העסק שחיפשתם?</p>
          <p className="mt-0.5 text-sm text-slate-600">ספרו לנו מה אתם מחפשים, ונעדכן אתכם במייל כשיעלה עסק מתאים.</p>
        </div>
      </div>
      <div className="flex w-full shrink-0 flex-col items-stretch gap-2 sm:w-auto sm:items-center">
        <Link
          href="/dream-business"
          className="inline-flex items-center justify-center rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
        >
          קבלו התראה על עסק מתאים
        </Link>
        <Link href="/quiz" className="text-center text-sm font-semibold text-brand-700 hover:underline">
          לא בטוחים מה לחפש? מבחן של דקה
        </Link>
      </div>
    </div>
  );
}
