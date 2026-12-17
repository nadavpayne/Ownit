import Link from "next/link";
import { getCityLinks } from "@/lib/seo/browseLinks";
import { WITHOUT_BROKER_PATH } from "@/lib/seo/withoutBrokerPage";

/**
 * "עסקים למכירה לפי עיר": a closed section that opens to links to every city page with live listings.
 * A native <details>, so the links stay in the HTML and crawlers reach the city pages from
 * /businesses and the home page, with no script.
 */
export async function CityLinks() {
  const cities = await getCityLinks();
  if (cities.length === 0) return null;
  return (
    <section className="mx-auto max-w-6xl px-4 pb-12">
      <details className="group rounded-2xl border border-slate-200 bg-white">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-base font-bold text-slate-800 [&::-webkit-details-marker]:hidden">
          <h2>עסקים למכירה לפי עיר</h2>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-5 w-5 shrink-0 text-slate-500 transition-transform group-open:rotate-180"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </summary>
        <ul className="grid gap-x-6 gap-y-1 border-t border-slate-100 px-5 py-4 sm:grid-cols-2 md:grid-cols-3">
          {cities.map((city) => (
            <li key={city.path}>
              <Link href={city.path} className="block py-1.5 text-sm text-slate-700 hover:text-brand-700 hover:underline">
                עסקים למכירה ב{city.name}
              </Link>
            </li>
          ))}
        </ul>
      </details>
      {/* Visible, so the home page and /businesses link to the no-broker page with its search phrase (keyword research 16.12.2026) */}
      <p className="mt-3 px-1 text-sm">
        <Link href={WITHOUT_BROKER_PATH} className="font-semibold text-brand-700 hover:underline">
          כל העסקים למכירה ללא תיווך
        </Link>
      </p>
    </section>
  );
}
