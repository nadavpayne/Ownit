import { formatNumber, formatPrice } from "@/lib/format";
import { PRICING_PLANS, periodLabel } from "@/lib/pricing";
import { ORG_FACTS } from "@/lib/seo/site";

type SiteStats = { listings: number; sold: number; cities: number; categories: number };

/**
 * "מה זה Ownit?" near the bottom of the home page: one answer-first definition plus short facts,
 * written so search and AI engines can quote it as is. Same facts as llms.txt and /about.
 */
export function AboutOwnit({ stats }: { stats: SiteStats }) {
  const cheapest = PRICING_PLANS.reduce((a, b) => (b.price < a.price ? b : a));
  const facts = [
    `${formatNumber(stats.listings)} עסקים למכירה כרגע, ב-${stats.cities} ערים וב-${stats.categories} תחומים` +
      (stats.sold > 0 ? `, ו-${formatNumber(stats.sold)} עסקים שפורסמו ב-Ownit כבר נמכרו.` : "."),
    "לקונים החיפוש, הפנייה למוכר וההתראות על עסקים חדשים הם בחינם.",
    `מוכרים משלמים על חבילת פרסום ל-${periodLabel(cheapest)}, החל מ-${formatPrice(cheapest.price)}, ואין עמלה ואין אחוזים מהעסקה.`,
    "פניות של קונים מגיעות קודם לצוות Ownit, שבודק שהן רלוונטיות ומעביר אותן למוכר.",
    "עסקים שהגישו מסמכים כספיים ועברו בדיקה מקבלים תג \"מחזור מאומת\".",
    `Ownit הוקם על ידי ${ORG_FACTS.founder.name} ופועל מ${ORG_FACTS.city.name}.`,
  ];

  return (
    <section id="about-ownit" className="mx-auto max-w-4xl px-4 pb-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 md:p-7">
        <h2 className="text-2xl font-extrabold text-slate-900">מה זה Ownit?</h2>
        <p className="mt-3 leading-relaxed text-slate-700">
          Ownit הוא מרקטפלייס ישראלי לקנייה ומכירה של עסקים קטנים ובינוניים, ללא תיווך וללא עמלה על המכירה. בעלי עסקים
          מפרסמים את העסק בעצמם, וקונים מחפשים לפי תחום, אזור ומחיר, ופונים למוכר ישירות דרך האתר.
        </p>
        <ul className="mt-4 space-y-2 text-slate-700">
          {facts.map((fact) => (
            <li key={fact} className="flex gap-2">
              <span aria-hidden className="text-brand-600">✓</span>
              <span>{fact}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
