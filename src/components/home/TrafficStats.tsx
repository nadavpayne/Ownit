import { WEEKLY_TRAFFIC, plusLabel } from "@/lib/siteTraffic";

/** Home page, under the hero: the site's weekly traffic and live listing count, as three big numbers. */
export function TrafficStats({ liveCount }: { liveCount: number }) {
  const stats = [
    { value: plusLabel(WEEKLY_TRAFFIC.views), label: "צפיות באתר בשבוע" },
    { value: plusLabel(WEEKLY_TRAFFIC.visitors), label: "משתמשים פעילים בשבוע" },
    { value: String(liveCount), label: "עסקים פעילים למכירה" },
  ];
  return (
    <section aria-label="Ownit במספרים" className="relative z-10 mx-auto -mt-6 max-w-4xl px-4 md:-mt-14">
      <dl className="grid grid-cols-3 rounded-2xl border border-slate-200 bg-white py-4 shadow-lg md:py-6">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col items-center border-s border-slate-100 px-2 text-center first:border-s-0">
            <dt className="order-2 mt-1 text-[11px] leading-tight text-slate-500 md:text-sm">{s.label}</dt>
            <dd className="order-1 text-xl font-extrabold text-brand-600 md:text-4xl">{s.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
