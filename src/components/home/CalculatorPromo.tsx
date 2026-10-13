import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { CalculatorIcon } from "@/components/calculator/CalculatorIcon";

const POINTS = ["הערכה תוך דקה", "טווח שווי גבוה ונמוך", "חינם לגמרי"];

export function CalculatorPromo() {
  return (
    <section className="px-4 py-8">
      <div className="mx-auto grid max-w-4xl overflow-hidden rounded-3xl border border-slate-200 bg-white md:grid-cols-2">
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
