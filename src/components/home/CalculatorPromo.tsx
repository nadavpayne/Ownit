import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { CalculatorIcon } from "@/components/calculator/CalculatorIcon";

const POINTS = ["הערכה תוך דקה", "טווח שווי גבוה ונמוך", "חינם לגמרי"];

/** Home-page promo for the valuation calculator: a short strip on phones, the full two-panel card from md up. */
export function CalculatorPromo() {
  return (
    // Phones: no top padding, the section above already leaves the gap
    <section className="px-4 pb-8 md:pt-8">
      {/* Phones: title, one line and the button */}
      <div className="mx-auto flex max-w-4xl items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 md:hidden">
        <CalculatorIcon className="h-10 w-10 shrink-0 text-navy-900" />
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-bold text-slate-900">כמה שווה העסק שלך?</h2>
          <p className="text-xs text-slate-500">הערכת שווי חינם תוך דקה</p>
        </div>
        <Link href="/calculator" className="shrink-0">
          <Button className="px-3 py-2 text-xs">לחישוב</Button>
        </Link>
      </div>

      <div className="mx-auto hidden max-w-4xl overflow-hidden rounded-3xl border border-slate-200 bg-white md:grid md:grid-cols-2">
        <div className="flex flex-col items-center justify-center gap-3 bg-slate-50 px-6 py-10 text-center text-navy-900">
          <CalculatorIcon className="h-14 w-14" />
          <p className="text-2xl font-extrabold">מחשבון שווי עסק</p>
          <p className="max-w-xs text-sm text-slate-500">לפי התחום, המחזור והרווח של העסק שלכם</p>
        </div>
        <div className="flex flex-col justify-center px-6 py-8">
          <h2 className="text-xl font-bold text-slate-900">כמה שווה העסק שלך?</h2>
          <ul className="mt-4 divide-y divide-slate-100 border-y border-slate-100">
            {POINTS.map((point) => (
              <li key={point} className="flex items-center gap-2 py-3 text-sm text-slate-700">
                <span className="text-brand-600" aria-hidden="true">
                  ✓
                </span>
                {point}
              </li>
            ))}
          </ul>
          <Link href="/calculator" className="mt-5">
            <Button className="w-full">לקבלת הערכת שווי</Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
