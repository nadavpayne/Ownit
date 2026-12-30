import Link from "next/link";
import { getCityLinks } from "@/lib/seo/browseLinks";
import { SHARON_CITIES, SHARON_MIN_LISTINGS, SHARON_PATH } from "@/lib/seo/sharonPage";
import { WITHOUT_BROKER_PATH } from "@/lib/seo/withoutBrokerPage";

/**
 * "עסקים למכירה לפי עיר": a closed section that opens to links to every city page with live listings.
 * A native <details>, so the links stay in the HTML and crawlers reach the city pages from
 * /businesses and the home page, with no script.
 */
export async function CityLinks() {
  const cities = await getCityLinks();
  if (cities.length === 0) return null;
  const netanya = cities.find((c) => c.name === "נתניה");
  // Counts the cities that have a page of their own, so it never links to an area page that's too thin
  const inSharon = cities.filter((c) => SHARON_CITIES.includes(c.name)).reduce((sum, c) => sum + c.count, 0);
  const visible = [
    ...(netanya ? [{ path: netanya.path, label: "עסקים למכירה בנתניה" }] : []),
    ...(inSharon >= SHARON_MIN_LISTINGS ? [{ path: SHARON_PATH, label: "עסקים למכירה בשרון" }] : []),
    { path: WITHOUT_BROKER_PATH, label: "כל העסקים למכירה ללא תיווך" },
  ];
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
      {/* Visible, so the home page and /businesses link to these pages with their search phrases (keyword research 16.12 and 30.12.2026) */}
      <p className="mt-3 flex flex-wrap gap-x-5 gap-y-2 px-1 text-sm">
        {visible.map((link) => (
          <Link key={link.path} href={link.path} className="font-semibold text-brand-700 hover:underline">
            {link.label}
          </Link>
        ))}
      </p>
    </section>
  );
}
