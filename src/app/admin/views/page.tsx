import Link from "next/link";
import { requireAdminPage } from "@/lib/adminGuard";
import { getDailyViews, getTopListings, getViewTotals, type TopListing } from "@/lib/viewStats";
import { ViewsChart } from "@/components/admin/ViewsChart";
import { formatNumber } from "@/lib/format";

export const metadata = { title: "צפיות" };
// Fresh numbers on every visit
export const dynamic = "force-dynamic";

/** /admin/views: listing views for the whole site, including visitors who declined cookies. */
export default async function AdminViewsPage() {
  await requireAdminPage();

  const [daily, today, week, month, topWeek, topMonth] = await Promise.all([
    getDailyViews(30),
    getViewTotals(1),
    getViewTotals(7),
    getViewTotals(30),
    getTopListings(7),
    getTopListings(30),
  ]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-extrabold text-slate-900">צפיות במודעות</h1>
      <p className="mt-1 text-sm text-slate-500">
        כל מי שפתח מודעה נספר פעם אחת ביום בכל מודעה, גם אם לא אישר עוגיות. בלי מנהלים ובלי הבדיקה האוטומטית. עמודים שאינם
        מודעות (דף הבית, חיפוש) לא נספרים כאן.
      </p>

      <section className="mt-6 grid gap-3 sm:grid-cols-3">
        <Stat label="היום" totals={today} />
        <Stat label="7 ימים" totals={week} />
        <Stat label="30 ימים" totals={month} />
      </section>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="mb-4 text-base font-bold text-slate-900">30 הימים האחרונים</h2>
        <ViewsChart days={daily} />
      </section>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <TopList title="הכי נצפים השבוע" rows={topWeek} />
        <TopList title="הכי נצפים ב-30 יום" rows={topMonth} />
      </div>
    </div>
  );
}

/** One period: views, distinct visitors, and how many of them were signed in. */
function Stat({ label, totals }: { label: string; totals: { views: number; visitors: number; signedIn: number } }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <p className="text-sm font-semibold text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-extrabold text-slate-900">{formatNumber(totals.visitors)} מבקרים</p>
      <p className="mt-1 text-sm text-slate-600">
        {formatNumber(totals.views)} צפיות במודעות · {formatNumber(totals.signedIn)} מחוברים
      </p>
    </div>
  );
}

/** Ranked listings with their view count, each linking to the listing. */
function TopList({ title, rows }: { title: string; rows: TopListing[] }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="mb-3 text-base font-bold text-slate-900">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-slate-400">אין עדיין צפיות בתקופה הזו.</p>
      ) : (
        <ol className="space-y-2 text-sm">
          {rows.map((r, i) => (
            <li key={r.id} className="flex items-baseline justify-between gap-3">
              <Link href={r.path} className="min-w-0 truncate text-slate-800 hover:text-brand-700 hover:underline">
                <span className="text-slate-400">{i + 1}.</span> {r.title} <span className="text-xs text-slate-400">#{r.listingNumber}</span>
              </Link>
              <span className="shrink-0 font-semibold text-slate-900">{formatNumber(r.views)}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
