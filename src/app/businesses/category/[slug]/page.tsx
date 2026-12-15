import { BrowseLanding, browseLandingMetadata } from "@/components/business/search/BrowseLanding";

type Props = { params: Promise<{ slug: string }> };

// Listings change through the day: rebuilt at most every 5 minutes, like the home page.
// No paths at build time: each page is built on its first visit, then served from the cache.
export const revalidate = 300;
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props) {
  return browseLandingMetadata({ category: (await params).slug });
}

// Listings in one category group, e.g. /businesses/category/restaurants
export default async function CategoryPage({ params }: Props) {
  return <BrowseLanding slugs={{ category: (await params).slug }} />;
}
