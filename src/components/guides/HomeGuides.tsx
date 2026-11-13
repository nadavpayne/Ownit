import Link from "next/link";
import { PUBLISHED_GUIDES } from "@/content/guides";

// The three guides the home page features, in this order; any not yet published are skipped
const FEATURED = ["selling-a-business-in-israel", "buying-an-existing-business", "small-business-valuation"];

/** "מדריכים למוכרים ולקונים": three featured guides above the footer, and the link to /guides. */
export function HomeGuides() {
  const guides = FEATURED.map((slug) => PUBLISHED_GUIDES.find((g) => g.slug === slug)).filter((g) => g !== undefined);
  if (guides.length === 0) return null;
  return (
    <section className="mx-auto max-w-6xl px-4 pb-12">
      <h2 className="text-lg font-bold text-slate-800">
        <Link href="/guides" className="hover:text-brand-700">מדריכים למוכרים ולקונים</Link>
      </h2>
      <ul className="mt-4 grid gap-4 md:grid-cols-3">
        {guides.map((guide) => (
          <li key={guide.slug}>
            <Link
              href={`/guides/${guide.slug}`}
              className="block h-full rounded-2xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-md"
            >
              <span className="block font-bold text-slate-900">{guide.title}</span>
              <span className="mt-1 block text-sm text-slate-600">{guide.description}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/guides" className="mt-4 inline-block text-sm font-semibold text-brand-700 hover:underline">
        לכל המדריכים ←
      </Link>
    </section>
  );
}
