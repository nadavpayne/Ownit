import Link from "next/link";
import type { getBusinessHealthSummary } from "@/lib/healthCheck";
import { israelDate } from "@/lib/views";
import { formatDateTime } from "@/lib/format";

type Summary = NonNullable<Awaited<ReturnType<typeof getBusinessHealthSummary>>>;

const timeOnly = (date: Date) =>
  new Intl.DateTimeFormat("he-IL", { timeStyle: "short", timeZone: "Asia/Jerusalem" }).format(date);

/** Admin-only: shows the health check is running on this listing (kept out of the public view count). */
export function BusinessHealthLine({ summary }: { summary: Summary }) {
  const last = israelDate(summary.lastRunAt) === israelDate() ? timeOnly(summary.lastRunAt) : formatDateTime(summary.lastRunAt);
  const problems = summary.issues.length;

  return (
    <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-500">
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0">
        <path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6z" />
        <path d="M9 12l2 2 4-4" />
      </svg>
      <span>
        בדיקת תקינות: {summary.runsToday} היום · אחרונה {last} ·{" "}
        {problems === 0 ? (
          <span className="font-semibold text-emerald-600">תקין</span>
        ) : (
          <Link href="/admin/health" className="font-semibold text-red-600 hover:underline">
            {problems} {problems === 1 ? "בעיה" : "בעיות"}
          </Link>
        )}
      </span>
      <span className="text-xs text-slate-400">(מוצג רק לאדמינים)</span>
    </p>
  );
}
