import { BrowseLanding, browseLandingMetadata } from "@/components/business/search/BrowseLanding";

type Props = { params: Promise<{ slug: string; city: string }> };

// Listings change through the day: rebuilt at most every 5 minutes, like the home page.
// No paths at build time: each page is built on its first visit, then served from the cache.
export const revalidate = 300;
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props) {
  const { slug, city } = await params;
  return browseLandingMetadata({ category: slug, city });
}

// Listings in one category group and city, e.g. /businesses/category/restaurants/tel-aviv
export default async function CategoryCityPage({ params }: Props) {
  const { slug, city } = await params;
  return <BrowseLanding slugs={{ category: slug, city }} />;
}
