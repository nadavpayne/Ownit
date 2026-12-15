import { TypeLanding, typeLandingMetadata } from "@/components/business/search/TypeLanding";

type Props = { params: Promise<{ slug: string }> };

// Listings change through the day: rebuilt at most every 5 minutes, like the home page.
// No paths at build time: each page is built on its first visit, then served from the cache.
export const revalidate = 300;
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props) {
  return typeLandingMetadata((await params).slug);
}

// One kind of business, e.g. /businesses/type/pizzeria (only the categories in lib/seo/typePages)
export default async function TypePage({ params }: Props) {
  return <TypeLanding slug={(await params).slug} />;
}
