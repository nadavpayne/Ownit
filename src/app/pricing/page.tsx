import type { Metadata } from "next";
import Link from "next/link";
import { PlanTierCard } from "@/components/checkout/PlanTierCard";
import { InquiryPromise } from "@/components/checkout/InquiryPromise";
import { PaymentBadges } from "@/components/checkout/PaymentBadges";
import { CHARGES_ONLY_FOR_ADS, PRICING_PLANS, goLiveText, periodLabel, planPriceText, priceLabel } from "@/lib/pricing";
import { socialMetadata } from "@/lib/seo/social";
import { fastSlotsLeft } from "@/lib/payments/fastCap";
import { getInstagramFollowers } from "@/lib/instagramFollowers";

const TITLE = `פרסום עסק למכירה ל-${periodLabel(PRICING_PLANS[0])}: המחירים`;
const DESCRIPTION = `חבילות פרסום לעסק למכירה ב-Ownit: ${PRICING_PLANS.map((p) => `${p.name} ${planPriceText(p)}`).join(", ")}, כולל מע״מ. בלי עמלת תיווך על המכירה.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...socialMetadata({ title: `${TITLE} | Ownit`, description: DESCRIPTION, url: "/pricing" }),
  alternates: { canonical: "/pricing" },
};

const LINK = "font-semibold text-brand-700 underline underline-offset-2";

// Re-checked every minute: whether מכירה מהירה still has a free slot, and the Instagram follower count
export const revalidate = 60;

/** /pricing: the three packages with price, period and benefits, each with a buy button to /checkout. */
export default async function PricingPage() {
  const [slotsLeft, instagramFollowers] = await Promise.all([fastSlotsLeft(), getInstagramFollowers()]);
  const plan = PRICING_PLANS[0];
  const maxInstallments = Math.max(...PRICING_PLANS.map((p) => p.maxInstallments));
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-3xl font-extrabold text-slate-900 md:text-4xl">פרסום העסק ל-{periodLabel(plan)}</h1>
      <p className="mt-3 max-w-2xl text-slate-600">
        כל המסלולים הם ל-{plan.durationDays} יום. משלמים מראש, בעד {maxInstallments} תשלומים חודשיים. כל המחירים כוללים מע״מ. אין עמלת תיווך על המכירה. לקונים, החיפוש והפנייה על
        עסק הם בלי תשלום.
      </p>

      <InquiryPromise className="mt-6 max-w-2xl" />

      <section aria-label="חבילות פרסום" className="mt-10 grid gap-5 md:grid-cols-3 md:gap-4">
        {PRICING_PLANS.map((p) => (
          <PlanTierCard
            key={p.id}
            plan={p}
            footnote={goLiveText(p)}
            instagramFollowers={instagramFollowers}
            slotsLeft={p.id === "fast" ? slotsLeft : undefined}
            action={
              <Link
                href={`/checkout?plan=${p.id}`}
                className="inline-flex w-full items-center justify-center rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-700"
              >
                {`לרכישת ${p.name}`}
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
