import Link from "next/link";
import { Button } from "@/components/ui/Button";

const PREVIEW_FIELDS = ["תחום העסק", "עיר", "מחזור שנתי", "רווח חודשי לבעלים"];
const CALLBACK = encodeURIComponent("/calculator");

/**
 * Shown to visitors who aren't logged in: a blurred, non-interactive preview of
 * the calculator behind a sign-up / log-in prompt that returns them here.
 */
export function LockedCalculator() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="relative">
        <div
          aria-hidden="true"
          inert
          className="pointer-events-none grid select-none grid-cols-1 gap-8 opacity-60 blur-[2px] lg:grid-cols-5"
        >
          <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-3">
            <p className="text-lg font-bold text-slate-900">פרטי העסק</p>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {PREVIEW_FIELDS.map((label) => (
                <div key={label}>
                  <p className="mb-1.5 text-sm font-semibold text-slate-800">{label}</p>
                  <div className="h-12 rounded-xl border border-slate-300 bg-white" />
                </div>
              ))}
            </div>
          </section>
          <section className="rounded-2xl bg-slate-50 p-6 lg:col-span-2">
            <p className="text-lg font-bold text-navy-900">הערכת שווי</p>
            <p className="mt-5 text-sm font-semibold text-slate-600">הערכה גבוהה</p>
            <div className="mt-2 h-8 w-40 rounded-lg bg-slate-200" />
            <hr className="my-4 border-slate-300" />
            <p className="text-sm font-semibold text-slate-600">הערכה נמוכה</p>
            <div className="mt-2 h-8 w-32 rounded-lg bg-slate-200" />
          </section>
        </div>

        <div className="absolute inset-0 flex items-start justify-center pt-8 lg:items-center lg:pt-0">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xl">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
              <LockIcon />
            </span>
            <h2 className="mt-4 text-xl font-extrabold text-slate-900">כדי לחשב את שווי העסק צריך להתחבר</h2>
            <p className="mt-2 text-sm text-slate-500">ההרשמה חינמית ולוקחת פחות מדקה</p>
            <div className="mt-6 flex justify-center gap-3">
              <Link href={`/register?callbackUrl=${CALLBACK}`}>
                <Button>הרשמה</Button>
              </Link>
              <Link href={`/login?callbackUrl=${CALLBACK}`}>
                <Button variant="outline">התחברות</Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function LockIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-6 w-6"
    >
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}
