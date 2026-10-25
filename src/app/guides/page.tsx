import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GUIDES } from "@/content/guides";
import { socialMetadata } from "@/lib/seo/social";

const TITLE = "מדריכים לקנייה ומכירה של עסקים";
const DESCRIPTION = "מדריכים מעשיים למוכרים ולקונים: איך מוכרים עסק בלי מתווך, כמה שווה העסק שלכם ומה לבדוק לפני שקונים.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/guides" },
  ...socialMetadata({ title: `${TITLE} | Ownit`, description: DESCRIPTION, url: "/guides" }),
};

// /guides: every guide visible here (drafts only outside the live site)
export default function GuidesPage() {
  if (GUIDES.length === 0) notFound();
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-2xl font-extrabold text-slate-900 md:text-3xl">{TITLE}</h1>
      <p className="mt-2 text-slate-500">{DESCRIPTION}</p>
      <ul className="mt-8 space-y-4">
        {GUIDES.map((guide) => (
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
    </div>
  );
}
