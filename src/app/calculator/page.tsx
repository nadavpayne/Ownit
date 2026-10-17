import type { Metadata } from "next";
import { getCategoryGroups, getCities } from "@/lib/queries";
import { getComparablesByGroup } from "@/lib/valuationQueries";
import { ValuationCalculator } from "@/components/calculator/ValuationCalculator";

export const metadata: Metadata = {
  title: "מחשבון שווי עסק | Ownit",
  description: "הערכת שווי מהירה וחינמית לעסק שלכם, לפי תחום, עיר, מחזור ורווח.",
};

// Open to everyone, no account needed. An account is asked for only when a visitor
// goes on to publish their business (the last step of the /add-business wizard).
export default async function CalculatorPage() {
  const [groups, cities, comparables] = await Promise.all([
    getCategoryGroups(),
    getCities(),
    getComparablesByGroup(),
  ]);

  return (
    <div>
      <div className="border-b border-slate-200 bg-white py-8 text-center">
        <h1 className="mx-auto max-w-2xl px-4 text-2xl font-extrabold text-slate-900 md:text-3xl">
          כמה שווה העסק שלך?
        </h1>
        <p className="mt-2 px-4 text-slate-500">הערכת שווי מהירה וחינמית — לפי תחום, עיר, מחזור ורווח</p>
      </div>
      <ValuationCalculator
        groups={groups.map((g) => ({ id: g.id, slug: g.slug, name: g.name }))}
        cities={cities.map((c) => ({ id: c.id, name: c.name }))}
        comparables={comparables}
      />
    </div>
  );
}
