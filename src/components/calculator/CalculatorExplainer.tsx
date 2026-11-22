import Link from "next/link";
import { CALCULATOR_FAQ } from "@/content/calculator/faq";
import { GUIDES } from "@/content/guides";
import { FaqList } from "@/components/faq/FaqList";
import { estimateBusinessValue } from "@/lib/valuation";
import { formatPrice } from "@/lib/format";

// The worked example runs through the calculator's own formula, so its numbers always match it.
const EXAMPLE = { groupSlug: "restaurants", city: "נתניה", annualRevenue: 1_200_000, monthlyProfit: 25_000, age: "FROM_5_TO_10", trend: "STABLE" } as const;

// Guides that answer the next question a calculator visitor has, with the anchor text the SEO package
// set for each; only the ones published here are linked.
const RELATED_GUIDES = [
  { path: "/guides/small-business-valuation", label: "איך מחושב השווי" },
  { path: "/guides/business-goodwill", label: "איך מחשבים מוניטין של עסק" },
  { path: "/guides/business-valuation-for-sale", label: "הערכת שווי עסק למכירה" },
  { path: "/guides/selling-a-business-in-israel", label: "המדריך המלא למכירת עסק" },
];

/** "How the value is calculated", a worked example, the FAQ and related guides, under the calculator. */
export function CalculatorExplainer() {
  const example = estimateBusinessValue(EXAMPLE);
  const guides = RELATED_GUIDES.filter((g) => GUIDES.some((guide) => `/guides/${guide.slug}` === g.path));

  return (
    <section aria-labelledby="how-it-works" className="mx-auto max-w-3xl px-4 py-12 text-slate-700">
      <h2 id="how-it-works" className="text-2xl font-extrabold text-slate-900">
        איך מחשבים את שווי העסק
      </h2>
      <p className="mt-3 leading-relaxed">
        המחשבון מעריך את השווי בשיטה המקובלת לעסקים קטנים: <strong className="font-semibold text-slate-900">הרווח השנתי שהעסק מכניס לבעלים, כפול מכפיל שמקובל בענף</strong>. את התוצאה הוא בודק מול המחזור, ואז מתאים אותה לפרופיל של העסק.
      </p>
      <ol className="mt-4 list-decimal space-y-2 ps-6 leading-relaxed">
        <li>
          <strong className="font-semibold text-slate-900">רווח × מכפיל לענף.</strong> זה הבסיס, והוא מקבל את רוב המשקל. הרווח כולל את המשכורת שהבעלים מושכים לעצמם.
        </li>
        <li>
          <strong className="font-semibold text-slate-900">בדיקה מול המחזור.</strong> מכפיל מחזור מקובל לענף, כדי שהשווי יישאר בטווח הגיוני.
        </li>
        <li>
          <strong className="font-semibold text-slate-900">התאמה לפרופיל.</strong> עיר, ותק, מגמה, תלות בבעלים ומסמכים כספיים מעלים או מורידים את השווי – יחד עד 40% לכל כיוון.
        </li>
        <li>
          <strong className="font-semibold text-slate-900">בלי רווח.</strong> אם לא מילאתם רווח, ההערכה נעשית לפי המחזור בלבד; עסק לא רווחי מוערך בעיקר לפי הציוד, המיקום והלקוחות.
        </li>
      </ol>
      <p className="mt-4 text-sm text-slate-500">
        המכפילים הם כללי אצבע מקובלים לעסקים קטנים, לא מחירים של עסקאות שנסגרו. המלאי מתומחר בנפרד ומתווסף למחיר.
      </p>

      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="font-bold text-slate-900">דוגמה</h3>
        <p className="mt-2 leading-relaxed">
          מסעדה ב{EXAMPLE.city} עם מחזור שנתי של {formatPrice(EXAMPLE.annualRevenue)} ורווח לבעלים של {formatPrice(EXAMPLE.monthlyProfit)} בחודש, שפועלת 5–10 שנים במגמה יציבה: המחשבון מעריך שווי של{" "}
          <strong className="font-semibold text-slate-900">
            {formatPrice(example.low)}–{formatPrice(example.high)}
          </strong>
          , לפני מלאי.
        </p>
      </div>

      <p className="mt-6 leading-relaxed">
        רוצים להשוות למחירים מבוקשים אמיתיים? עברו על{" "}
        <Link href="/businesses" className="font-semibold text-brand-700 underline-offset-2 hover:underline">
          עסקים למכירה
        </Link>{" "}
        מאותו תחום ובאזור דומה.
      </p>

      <h2 className="mt-12 text-2xl font-extrabold text-slate-900">שאלות נפוצות על המחשבון</h2>
      <FaqList className="mt-5" items={CALCULATOR_FAQ} />

      {guides.length > 0 && (
        <>
          <h2 className="mt-12 text-2xl font-extrabold text-slate-900">להמשך קריאה</h2>
          <ul className="mt-4 space-y-2">
            {guides.map((g) => (
              <li key={g.path}>
                <Link href={g.path} className="font-semibold text-brand-700 underline-offset-2 hover:underline">
                  {g.label}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
