import Link from "next/link";
import { getCityLinks } from "@/lib/seo/browseLinks";

/**
 * "עסקים למכירה לפי עיר": server-rendered links to every city page with live listings,
 * so crawlers reach the city pages from /businesses and the home page.
 */
export async function CityLinks() {
  const cities = await getCityLinks();
  if (cities.length === 0) return null;
  return (
    <section className="mx-auto max-w-6xl px-4 pb-12">
      <h2 className="mb-3 text-lg font-bold text-slate-800">עסקים למכירה לפי עיר</h2>
      <ul className="flex flex-wrap gap-2">
        {cities.map((city) => (
          <li key={city.path}>
            <Link
              href={city.path}
              className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-brand-500 hover:text-brand-700"
            >
              עסקים למכירה ב{city.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
