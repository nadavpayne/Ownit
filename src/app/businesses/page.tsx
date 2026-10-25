import type { Metadata } from "next";
import { BrowseView } from "@/components/business/search/BrowseView";
import { browseHeading, getBrowseData } from "@/lib/browse";
import { parseSearchParams } from "@/lib/businessSearch";
import { socialMetadata } from "@/lib/seo/social";
import { browsePath } from "@/lib/seo/slugs";

/**
 * "{category group} למכירה" / "… ב{city}" when filtered to a group or city, else "עסקים למכירה".
 * The canonical is the clean category / city page, so ?category= / ?city= links (and any other
 * filters on top) fold into it.
 */
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const { category, city } = parseSearchParams(await searchParams);
  const { groups, cities, groupSlugs, citySlugs } = await getBrowseData();
  const group = category ? groups.find((g) => g.id === category) : undefined;
  const cityRow = city && citySlugs[city] ? cities.find((c) => c.id === city) : undefined;
  const title = browseHeading({ group, city: cityRow });
  const description = "עסקים למכירה בכל הארץ – מסעדות, קיוסקים, חנויות, זכיינות ועוד. סננו לפי תחום, מיקום ומחיר.";
  const canonical = browsePath({ category: group && groupSlugs[group.id], city: cityRow && citySlugs[cityRow.id] });
  return {
    title,
    description,
    alternates: { canonical },
    ...socialMetadata({ title: `${title} | Ownit`, description, url: canonical }),
  };
}

export default async function BusinessesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <BrowseView state={parseSearchParams(await searchParams)} />;
}
