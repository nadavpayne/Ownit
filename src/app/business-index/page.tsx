import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import { formatNumber, formatPrice } from "@/lib/format";
import { byGroup, byRegion, indexRow, MIN_SAMPLE, type IndexRow } from "@/lib/marketIndex";
import { getMarketIndexListings } from "@/lib/queries";
import { breadcrumbJsonLd, datasetJsonLd } from "@/lib/seo/jsonLd";
import { absoluteUrl } from "@/lib/seo/site";
import { browsePath } from "@/lib/seo/slugs";
import { socialMetadata } from "@/lib/seo/social";

const TITLE = "מדד העסקים של Ownit";
const DESCRIPTION =
  "כמה מבקשים על עסק בישראל? מחירי ביקוש חציוניים, מחזורים ומכפילי רווח לפי תחום ואזור, מכל העסקים שמוצעים כרגע למכירה ב-Ownit. מתעדכן אוטומטית.";
const PATH = "/business-index";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  ...socialMetadata({ title: `${TITLE} | Ownit`, description: DESCRIPTION, url: PATH }),
};

// Live numbers, refreshed hourly
export const revalidate = 3600;

const LINK = "font-semibold text-brand-700 underline-offset-2 hover:underline";
const DASH = "—";

/** A median or a dash, so a row with too few listings never shows one listing's numbers. */
const money = (n: number | null) => (n == null ? DASH : formatPrice(n));
const years = (n: number | null) => (n == null ? DASH : `${n.toLocaleString("he-IL")} שנים`);

/** One table of index rows (by category or by region). */
function IndexTable({ caption, rows, link }: { caption: string; rows: IndexRow[]; link?: (row: IndexRow) => string }) {
  return (
    <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200">
      <table className="w-full min-w-[34rem] text-right text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-slate-50 text-slate-600">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">{caption}</th>
            <th scope="col" className="px-4 py-3 font-semibold">עסקים</th>
            <th scope="col" className="px-4 py-3 font-semibold">מחיר מבוקש חציוני</th>
            <th scope="col" className="px-4 py-3 font-semibold">מחזור שנתי חציוני</th>
            <th scope="col" className="px-4 py-3 font-semibold">מכפיל רווח חציוני</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-slate-800">
          {rows.map((row) => (
            <tr key={row.label}>
              <th scope="row" className="px-4 py-3 font-semibold">
                {link ? <Link href={link(row)} className={LINK}>{row.label}</Link> : row.label}
              </th>
              <td className="px-4 py-3">{formatNumber(row.listings)}</td>
              <td className="px-4 py-3">{money(row.medianPrice)}</td>
              <td className="px-4 py-3">{money(row.medianRevenue)}</td>
              <td className="px-4 py-3">{years(row.medianMultiple)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// "מדד העסקים של Ownit": Ownit's own asking-price data (lib/marketIndex), for buyers, sellers and AI engines
export default async function BusinessIndexPage() {
  const listings = await getMarketIndexListings();
  const all = indexRow("כל העסקים", listings);
  const groups = byGroup(listings);
  const regions = byRegion(listings);
  const updated = new Date();
  const updatedLabel = updated.toLocaleDateString("he-IL", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jerusalem" });

  return (
    <article className="mx-auto max-w-4xl px-4 py-12 leading-relaxed text-slate-700">
      <JsonLd
        data={[
          breadcrumbJsonLd([{ name: "דף הבית", path: "/" }, { name: TITLE, path: PATH }]),
          datasetJsonLd({
            url: absoluteUrl(PATH),
            name: TITLE,
            description: DESCRIPTION,
            dateModified: updated,
            measured: ["מחיר מבוקש חציוני", "מחזור שנתי חציוני", "מכפיל רווח חציוני (מחיר ÷ רווח שנתי לבעלים)"],
          }),
        ]}
      />

      <h1 className="text-3xl font-extrabold text-slate-900">{TITLE}</h1>
      <p className="mt-4 text-lg">
        מדד העסקים של Ownit מסכם את מחירי הביקוש והנתונים הכספיים של {formatNumber(all.listings)} העסקים שמוצעים כרגע
        למכירה ב-Ownit, לפי תחום ולפי אזור. הנתונים מתעדכנים אוטומטית מהמודעות באתר.
      </p>
      <p className="mt-2 text-sm text-slate-500">
        <time dateTime={updated.toISOString()}>נכון ל-{updatedLabel}</time> · מחירי ביקוש, לא מחירי עסקאות שנסגרו
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-brand-50 p-5">
          <p className="text-sm text-slate-600">עסקים למכירה עכשיו</p>
          <p className="mt-1 text-3xl font-extrabold text-brand-700">{formatNumber(all.listings)}</p>
        </div>
        <div className="rounded-2xl bg-brand-50 p-5">
          <p className="text-sm text-slate-600">מחיר מבוקש חציוני</p>
          <p className="mt-1 text-3xl font-extrabold text-brand-700">{money(all.medianPrice)}</p>
        </div>
        <div className="rounded-2xl bg-brand-50 p-5">
          <p className="text-sm text-slate-600">מכפיל רווח חציוני</p>
          <p className="mt-1 text-3xl font-extrabold text-brand-700">{years(all.medianMultiple)}</p>
        </div>
      </div>
      {all.medianMultiple != null && (
        <p className="mt-3">
          כלומר, עסק שמוצע למכירה ב-Ownit מתומחר בחציון בכ-{all.medianMultiple.toLocaleString("he-IL")} שנים של רווח נקי
          לבעלים.
        </p>
      )}

      <section className="mt-12">
        <h2 className="text-xl font-bold text-slate-900">מחירי עסקים לפי תחום</h2>
        <IndexTable caption="תחום" rows={groups} link={(row) => browsePath({ category: row.slug })} />
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-bold text-slate-900">מחירי עסקים לפי אזור</h2>
        <IndexTable caption="אזור" rows={regions} />
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-bold text-slate-900">איך המדד מחושב</h2>
        <ul className="mt-3 list-disc space-y-2 pe-5">
          <li>הנתונים לקוחים מכל העסקים שמפורסמים כרגע למכירה ב-Ownit. עסקים שנמכרו או הוסרו לא נכללים.</li>
          <li>המחירים הם מחירי הביקוש שהמוכרים פרסמו, ולא המחיר שבו נסגרה עסקה.</li>
          <li>
            החציון הוא הערך האמצעי: חצי מהעסקים מבקשים פחות וחצי יותר. הוא מוצג רק כשיש לפחות {MIN_SAMPLE} עסקים עם
            הנתון, ואחרת מופיע {DASH}.
          </li>
          <li>מחיר המדד לא כולל עסקים במחיר לפי פנייה, עסקים להשכרה (מחיר חודשי) ונדל&quot;ן כמו משרדים ומחסנים.</li>
          <li>
            מחזור ורווח נכללים רק כשהמוכר בחר להציג במודעה מספרים מדויקים. מכפיל הרווח הוא מחיר הביקוש חלקי הרווח הנקי
            השנתי לבעלים (רווח חודשי × 12).
          </li>
        </ul>
        <p className="mt-4">
          רוצים לדעת כמה שווה העסק שלכם? נסו את{" "}
          <Link href="/calculator" className={LINK}>מחשבון שווי העסק</Link>, או{" "}
          <Link href="/businesses" className={LINK}>עיינו בכל העסקים למכירה</Link>.
        </p>
      </section>
    </article>
  );
}
