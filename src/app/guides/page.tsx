import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GUIDES, isMarkdownGuide, type Guide } from "@/content/guides";
import { socialMetadata } from "@/lib/seo/social";

const TITLE = "מדריכים לקנייה ומכירה של עסקים | Ownit";
const HEADING = "מדריכים לקנייה ומכירה של עסקים";
const DESCRIPTION = "מדריכים מעשיים לקונים ולמוכרים של עסקים: מכירת עסק שלב אחר שלב, הערכת שווי, בדיקות לפני קנייה, פרסום מודעה ועוד.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/guides" },
  ...socialMetadata({ title: TITLE, description: DESCRIPTION, url: "/guides" }),
};

/** Which list a guide goes on: "both" guides (sellers_and_buyers) appear on each. The older goodwill guide is for sellers. */
function sides(guide: Guide): ("sellers" | "buyers")[] {
  const audience = isMarkdownGuide(guide) ? guide.audience : "sellers";
  if (audience === "sellers_and_buyers") return ["sellers", "buyers"];
  return audience === "sellers" ? ["sellers"] : ["buyers"];
}

/** One section of the list: the guide's H1 and its meta description as a teaser. */
function GuideList({ title, guides }: { title: string; guides: Guide[] }) {
  if (guides.length === 0) return null;
  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold text-slate-900">{title}</h2>
      <ul className="mt-4 space-y-4">
        {guides.map((guide) => (
          <li key={guide.slug}>
            <Link
              href={`/guides/${guide.slug}`}
              className="block rounded-2xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-md"
            >
              <span className="flex flex-wrap items-center gap-2">
                <span className="text-lg font-bold text-slate-900">{guide.title}</span>
                {!guide.reviewed && <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">טיוטה</span>}
              </span>
              <span className="mt-1 block text-sm text-slate-600">{guide.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

// /guides: every guide visible here (drafts only outside the live site), for sellers and for buyers
export default function GuidesPage() {
  if (GUIDES.length === 0) notFound();
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-2xl font-extrabold text-slate-900 md:text-3xl">{HEADING}</h1>
      <p className="mt-2 text-slate-500">{DESCRIPTION}</p>
      <GuideList title="למוכרים" guides={GUIDES.filter((g) => sides(g).includes("sellers"))} />
      <GuideList title="לקונים" guides={GUIDES.filter((g) => sides(g).includes("buyers"))} />
    </div>
  );
}
