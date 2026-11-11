import Link from "next/link";
import { BusinessCard } from "@/components/business/BusinessCard";
import { getBrowseData } from "@/lib/browse";
import { searchBusinesses } from "@/lib/queries";
import { BAKERIES } from "@/lib/seo/restaurantsPage";
import { TYPE_PAGES, typePath, typePathFor } from "@/lib/seo/typePages";

const CHIP =
  "inline-flex items-center rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-brand-500 hover:text-brand-700";

/**
 * Under the restaurants page's results: "לפי סוג עסק" links (the pizzerias and cafés pages, the
 * bakeries section), then the bakeries section with its listings.
 */
export async function RestaurantTypes() {
  const { groups } = await getBrowseData();
  const bakery = groups.flatMap((g) => g.categories).find((c) => c.slug === BAKERIES.categorySlug);
  const bakeries = bakery ? await searchBusinesses({ categoryId: bakery.id }) : [];
  // The page's H1 without "– ישירות מהבעלים": "פיצריות למכירה"
  const links = Object.entries(TYPE_PAGES).map(([slug, page]) => ({ name: page.heading.split(" – ")[0], href: typePath(slug) }));

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 pb-12">
      <nav aria-labelledby="by-type">
        <h2 id="by-type" className="mb-3 text-lg font-bold text-slate-800">לפי סוג עסק</h2>
        <ul className="flex flex-wrap gap-2">
          {links.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className={CHIP}>{link.name}</Link>
            </li>
          ))}
          <li>
            <a href={`#${BAKERIES.anchor}`} className={CHIP}>{BAKERIES.heading}</a>
          </li>
        </ul>
      </nav>

      <section id={BAKERIES.anchor} aria-labelledby={`${BAKERIES.anchor}-title`} className="scroll-mt-24">
        <h2 id={`${BAKERIES.anchor}-title`} className="text-xl font-bold text-slate-900">{BAKERIES.heading}</h2>
        <p className="mt-2 max-w-3xl leading-relaxed text-slate-600">{BAKERIES.text}</p>
        {bakeries.length > 0 && (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {bakeries.map((business) => (
              <BusinessCard key={business.id} business={business} rowOnMobile categoryHref={typePathFor(business.category.slug)} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
