import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import { getCategoryGroups, getCities } from "@/lib/queries";
import { getComparablesByGroup } from "@/lib/valuationQueries";
import { ValuationCalculator } from "@/components/calculator/ValuationCalculator";
import { LockedCalculator } from "@/components/calculator/LockedCalculator";

export const metadata: Metadata = {
  title: "מחשבון שווי עסק | Ownit",
  description: "הערכת שווי מהירה וחינמית לעסק שלכם, לפי תחום, עיר, מחזור ורווח.",
};

export default async function CalculatorPage() {
  const session = await auth();

  const header = (
    <div className="border-b border-slate-200 bg-white py-8 text-center">
      <h1 className="mx-auto max-w-2xl px-4 text-2xl font-extrabold text-slate-900 md:text-3xl">
        כמה שווה העסק שלך?
      </h1>
      <p className="mt-2 px-4 text-slate-500">הערכת שווי מהירה וחינמית — לפי תחום, עיר, מחזור ורווח</p>
    </div>
  );

  // The calculator is for registered users only
  if (!session?.user) {
    return (
      <div>
        {header}
        <LockedCalculator />
      </div>
    );
  }

  const [groups, cities, comparables] = await Promise.all([
    getCategoryGroups(),
    getCities(),
    getComparablesByGroup(),
  ]);

  return (
    <div>
      {header}
      <ValuationCalculator
        groups={groups.map((g) => ({ id: g.id, slug: g.slug, name: g.name }))}
        cities={cities.map((c) => ({ id: c.id, name: c.name }))}
        comparables={comparables}
      />
    </div>
  );
}
