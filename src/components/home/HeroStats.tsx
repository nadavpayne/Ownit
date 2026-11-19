import { formatNumber } from "@/lib/format";

type SiteStats = { listings: number; cities: number; categories: number };

/**
 * The live numbers under the home search, on the hero photo: businesses for sale now, cities,
 * fields, and no brokerage fee. Phones: one compact row the width of the search box.
 */
export function HeroStats({ stats }: { stats: SiteStats }) {
  const cells: [string, string][] = [
    [formatNumber(stats.listings), "עסקים למכירה"],
    [formatNumber(stats.cities), "ערים"],
    [formatNumber(stats.categories), "תחומים"],
    ["0 ₪", "עמלת תיווך"],
  ];
  return (
    <dl className="mx-auto mt-2 grid max-w-[17rem] grid-cols-4 gap-1 md:mt-5 md:max-w-2xl md:gap-3">
      {cells.map(([value, label]) => (
        <div key={label} className="flex flex-col-reverse rounded-lg bg-white/90 px-0.5 py-1 text-slate-900 shadow-sm md:rounded-2xl md:py-2.5">
          <dt className="text-[9px] leading-tight text-slate-600 md:mt-0.5 md:text-sm">{label}</dt>
          <dd className="text-sm font-extrabold leading-tight md:text-2xl">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
