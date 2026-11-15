import type { DayStat } from "@/lib/viewStats";

/** "15.11" from "2026-11-15". */
const shortDay = (day: string) => `${Number(day.slice(8, 10))}.${Number(day.slice(5, 7))}`;

/**
 * Distinct visitors per day as bars, oldest on the right (RTL reading order), with the number
 * on each bar's tooltip and every 7th date under the bars. Plain markup, no chart library.
 */
export function ViewsChart({ days }: { days: DayStat[] }) {
  const max = Math.max(1, ...days.map((d) => d.visitors));
  return (
    <figure>
      <div className="flex h-48 items-end gap-1" role="img" aria-label="מבקרים ייחודיים בכל יום, 30 הימים האחרונים">
        {days.map((d) => (
          <div key={d.day} className="group relative flex h-full flex-1 items-end" title={`${shortDay(d.day)}: ${d.visitors} מבקרים, ${d.views} צפיות`}>
            <div
              className="w-full rounded-t bg-brand-500 transition-colors group-hover:bg-brand-700"
              style={{ height: `${(d.visitors / max) * 100}%`, minHeight: d.visitors > 0 ? 2 : 0 }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-1 text-[10px] text-slate-400" aria-hidden="true">
        {days.map((d, i) => (
          <span key={d.day} className="flex-1 text-center">
            {(days.length - 1 - i) % 7 === 0 ? shortDay(d.day) : ""}
          </span>
        ))}
      </div>
      <figcaption className="mt-2 text-xs text-slate-500">מבקרים ייחודיים בכל יום (מעבר עם העכבר מציג את המספר)</figcaption>
    </figure>
  );
}
