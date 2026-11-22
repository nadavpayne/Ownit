import Link from "next/link";
import type { MarkdownGuide } from "@/content/guides/markdownGuides";
import { ORG_FACTS } from "@/lib/seo/site";

/** "2026-11-13" → "13 בנובמבר 2026" */
const formatGuideDate = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("he-IL", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jerusalem" });

// Typography for the rendered markdown: headings, lists, tables, links and the checklist.
// Kept here as child selectors so the markdown HTML needs no classes of its own.
export const GUIDE_BODY_CLASS = [
  "leading-relaxed text-slate-700",
  "[&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-slate-900",
  "[&_h3]:mt-6 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-slate-900",
  "[&_p]:mt-3 [&_strong]:font-semibold [&_strong]:text-slate-900",
  "[&_a:not(.not-prose)]:font-semibold [&_a:not(.not-prose)]:text-brand-700 [&_a:not(.not-prose)]:underline-offset-2 [&_a:not(.not-prose):hover]:underline",
  "[&_ul]:mt-3 [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-1.5 [&_ul]:ps-6 [&_ul]:marker:text-brand-600",
  "[&_ol]:mt-3 [&_ol]:flex [&_ol]:list-decimal [&_ol]:flex-col [&_ol]:gap-1.5 [&_ol]:ps-6 [&_ol]:marker:text-slate-500",
  // Checklist items: no bullet, the box stands in for it
  "[&_li:has(.task-box)]:list-none [&_ul:has(.task-box)]:ps-1",
  "[&_.table-scroll]:mt-4 [&_.table-scroll]:overflow-x-auto [&_.table-scroll]:rounded-2xl [&_.table-scroll]:border [&_.table-scroll]:border-slate-200",
  "[&_table]:w-full [&_table]:border-collapse [&_table]:text-sm [&_th]:bg-slate-50 [&_th]:px-3 [&_th]:py-2 [&_th]:text-start [&_th]:font-bold [&_th]:text-slate-900",
  "[&_td]:border-t [&_td]:border-slate-200 [&_td]:px-3 [&_td]:py-2 [&_td]:align-top",
  "[&_em]:text-sm [&_em]:text-slate-500",
].join(" ");

/** One markdown guide: its H1, a draft note while it waits for review, and the body. */
export function GuideArticle({ guide }: { guide: MarkdownGuide }) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      {!guide.reviewed && (
        <p role="note" className="mb-6 rounded-xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
          ממתין לבדיקה ולאישור: לא מופיע ברשימת המדריכים ולא נשלח למנועי חיפוש.
        </p>
      )}
      <h1 className="text-2xl font-extrabold text-slate-900 md:text-3xl">{guide.title}</h1>
      {/* Who wrote it and when: what Google and AI engines look for before trusting a guide */}
      <p className="mt-3 text-sm text-slate-500">
        נכתב על ידי{" "}
        <Link href="/about" className="font-semibold text-slate-700 underline-offset-2 hover:underline">
          {ORG_FACTS.founder.name}
        </Link>
        , מייסד Ownit · עודכן ב-
        <time dateTime={guide.modified}>{formatGuideDate(guide.modified)}</time>
      </p>
      <div className={GUIDE_BODY_CLASS} dangerouslySetInnerHTML={{ __html: guide.html }} />
      {/* One link to /businesses per guide: added here only when the text doesn't already have one */}
      {!guide.html.includes('href="/businesses"') && (
        <p className="mt-10 border-t border-slate-200 pt-6 leading-relaxed text-slate-700">
          רוצים לראות מה מוצע עכשיו? עברו על{" "}
          <Link href="/businesses" className="font-semibold text-brand-700 underline-offset-2 hover:underline">
            עסקים למכירה
          </Link>{" "}
          ב-Ownit, ישירות מהבעלים.
        </p>
      )}
    </article>
  );
}
