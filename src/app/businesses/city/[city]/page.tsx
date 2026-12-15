import { BrowseLanding, browseLandingMetadata } from "@/components/business/search/BrowseLanding";

type Props = { params: Promise<{ city: string }> };

// Listings change through the day: rebuilt at most every 5 minutes, like the home page.
// No paths at build time: each page is built on its first visit, then served from the cache.
export const revalidate = 300;
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props) {
  return browseLandingMetadata({ city: (await params).city });
}

// Listings in one city, e.g. /businesses/city/tel-aviv
export default async function CityPage({ params }: Props) {
  return <BrowseLanding slugs={{ city: (await params).city }} />;
}
