import { BrowseLanding, browseLandingMetadata } from "@/components/business/search/BrowseLanding";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  return browseLandingMetadata({ category: (await params).slug });
}

// Listings in one category group, e.g. /businesses/category/restaurants
export default async function CategoryPage({ params }: Props) {
  return <BrowseLanding slugs={{ category: (await params).slug }} />;
}
