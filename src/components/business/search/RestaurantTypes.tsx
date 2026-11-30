import Link from "next/link";
import { getBrowseData } from "@/lib/browse";
import { countBusinesses } from "@/lib/queries";
import { TYPE_PAGES, typePageMinListings, typePath } from "@/lib/seo/typePages";

/** The type pages (in one group, or all) with enough live listings to be indexed, and their counts. */
async function getTypeLinks(groupSlug?: string) {
  const { groups } = await getBrowseData();
  const categories = groups.filter((g) => !groupSlug || g.slug === groupSlug).flatMap((g) => g.categories);
  const links = await Promise.all(
    Object.entries(TYPE_PAGES).map(async ([slug, page]) => {
      const ids = categories.filter((c) => page.categories.includes(c.slug)).map((c) => c.id);
      const count = ids.length ? await countBusinesses({ categoryId: ids.join(",") }) : 0;
      return { name: page.linkName, href: typePath(slug), count, min: typePageMinListings(slug) };
    })
  );
  // On the general lists (home, /businesses): the restaurants group page first, with its search phrase as the link text
  const restaurants = !groupSlug && groups.find((g) => g.slug === "restaurants");
  if (restaurants) {
    const count = await countBusinesses({ categoryId: restaurants.categories.map((c) => c.id).join(",") });
    links.unshift({ name: "מסעדות למכירה", href: "/businesses/category/restaurants", count, min: 1 });
  }
  return links.filter((l) => l.count >= l.min);
}

/** "לפי סוג עסק": links to the type pages, under a group page's results (its own types) and /businesses' (all). */
export async function RestaurantTypes({ groupSlug }: { groupSlug?: string } = {}) {
  const links = await getTypeLinks(groupSlug);
  if (links.length === 0) return null;
  return (
    <nav aria-labelledby="by-type" className="mx-auto max-w-6xl px-4 pb-8">
      <h2 id="by-type" className="mb-3 text-lg font-bold text-slate-800">לפי סוג עסק</h2>
      <ul className="flex flex-wrap gap-2">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-brand-500 hover:text-brand-700"
            >
              {link.name}
              <span className="text-xs font-normal text-slate-400">({link.count})</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
