import type { Metadata } from "next";
import Link from "next/link";
import { PlanTierCard } from "@/components/checkout/PlanTierCard";
import { PaymentBadges } from "@/components/checkout/PaymentBadges";
import { CHARGES_ONLY_FOR_ADS, PRICING_PLANS, goLiveText, periodLabel, priceLabel } from "@/lib/pricing";
import { socialMetadata } from "@/lib/seo/social";
import { isFastFull } from "@/lib/payments/fastCap";

const TITLE = "מחירים";
const DESCRIPTION = `חבילות פרסום לעסק למכירה ב-Ownit: ${PRICING_PLANS.map((p) => `${p.name} ${priceLabel(p.price)}`).join(", ")}, ל-${periodLabel(PRICING_PLANS[0])}, כולל מע״מ. בלי עמלת תיווך על המכירה.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...socialMetadata({ title: `${TITLE} | Ownit`, description: DESCRIPTION, url: "/pricing" }),
  alternates: { canonical: "/pricing" },
};

// Phones stack בסיסי (free) first, then מודגש, then מכירה מהירה (user, 07.12.2026); from md up the same order runs right to left (as in PlanPicker).
const DESKTOP_ORDER = { basic: "md:order-1", featured: "md:order-2", fast: "md:order-3" } as const;
const LINK = "font-semibold text-brand-700 underline underline-offset-2";

// Re-checked every minute: whether מכירה מהירה still has a free slot
export const revalidate = 60;

/** /pricing: the three packages with price, period and benefits, each with a buy button to /checkout. */
export default async function PricingPage() {
  const fastFull = await isFastFull();
  const plan = PRICING_PLANS[0];
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-3xl font-extrabold text-slate-900 md:text-4xl">מחירים</h1>
      <p className="mt-3 max-w-2xl text-slate-600">
        פרסום עסק למכירה ב-Ownit הוא חבילה ל-{periodLabel(plan)} ({plan.durationDays} יום). החבילה הבסיסית בחינם, ובחבילות בתשלום משלמים פעם אחת מראש. כל המחירים כוללים מע״מ. אין עמלת תיווך על המכירה. לקונים, החיפוש והפנייה על
        עסק הם בלי תשלום.
      </p>

      <section aria-label="חבילות פרסום" className="mt-12 grid gap-5 md:grid-cols-3 md:gap-4">
        {PRICING_PLANS.map((p) => (
          <PlanTierCard
            key={p.id}
            plan={p}
            footnote={goLiveText(p)}
            soldOut={fastFull && p.id === "fast"}
            className={DESKTOP_ORDER[p.id]}
            action={
              <Link
                href={`/checkout?plan=${p.id}`}
                className="inline-flex w-full items-center justify-center rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-700"
              >
                {p.price === 0 ? "לפרסום בחינם" : `לרכישת ${p.name}`}
              </Link>
            }
          />
        ))}
      </section>

      <PaymentBadges className="mt-6 justify-center" />

      <div className="mx-auto mt-10 max-w-3xl space-y-3 rounded-2xl bg-slate-50 p-5 text-sm leading-relaxed text-slate-700">
        <p>
          <strong>אין ביטולים ואין החזרים.</strong> התשלום על חבילה סופי ואינו מוחזר בשום מקרה, גם אם העסק נמכר במהלך
          התקופה. הפרטים ב
          <Link href="/refund-policy" className={LINK}>
            מדיניות הביטולים
          </Link>
          .
        </p>
        <p>
          בסוף התקופה אפשר לחדש: {PRICING_PLANS.map((p) => `${p.name} ${priceLabel(p.renewalPrice)}`).join(", ")} (כולל
          מע״מ). החבילה לא מתחדשת אוטומטית.
        </p>
        <p>{CHARGES_ONLY_FOR_ADS}</p>
        <p>
          כל התנאים ב
          <Link href="/terms#paid-listings" className={LINK}>
            תקנון
          </Link>
          . שאלות נוספות ב
          <Link href="/faq" className={LINK}>
            שאלות ותשובות
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
