import { BrowseLanding, browseLandingMetadata } from "@/components/business/search/BrowseLanding";

type Props = { params: Promise<{ slug: string; city: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug, city } = await params;
  return browseLandingMetadata({ category: slug, city });
}

// Listings in one category group and city, e.g. /businesses/category/restaurants/tel-aviv
export default async function CategoryCityPage({ params }: Props) {
  const { slug, city } = await params;
  return <BrowseLanding slugs={{ category: slug, city }} />;
}
