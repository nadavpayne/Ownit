import { WEEKLY_TRAFFIC } from "@/lib/siteTraffic";

/**
 * Home page, under the hero: the site's weekly traffic and live listing count, as three numbers.
 * Numbers in ink, labels in grey; the brand orange is spent only on the "+" marks.
 */
export function TrafficStats({ liveCount }: { liveCount: number }) {
  const stats = [
    { value: WEEKLY_TRAFFIC.views, plus: true, label: "צפיות באתר בשבוע" },
    { value: WEEKLY_TRAFFIC.visitors, plus: true, label: "משתמשים פעילים בשבוע" },
    { value: liveCount, plus: false, label: "עסקים פעילים למכירה" },
  ];
  return (
    <section aria-label="Ownit במספרים" className="relative z-10 mx-auto -mt-6 max-w-2xl px-8 md:-mt-12">
      <dl className="grid grid-cols-3 rounded-2xl border border-slate-200/70 bg-white py-3.5 shadow-[0_10px_30px_-12px_rgb(15_23_42_/_0.25)] md:py-5">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col items-center border-s border-slate-100 px-2 text-center first:border-s-0">
            <dt className="order-2 mt-0.5 text-balance text-xs leading-snug text-slate-500 md:text-sm">{s.label}</dt>
            {/* LTR so the plus follows the number ("11,000+") inside the RTL page */}
            <dd dir="ltr" className="order-1 text-2xl font-bold tracking-tight text-navy-900 tabular-nums md:text-3xl">
              {s.value.toLocaleString("en-US")}
              {s.plus && <span className="text-brand-600">+</span>}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
