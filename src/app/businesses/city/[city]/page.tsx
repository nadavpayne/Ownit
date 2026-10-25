import { BrowseLanding, browseLandingMetadata } from "@/components/business/search/BrowseLanding";

type Props = { params: Promise<{ city: string }> };

export async function generateMetadata({ params }: Props) {
  return browseLandingMetadata({ city: (await params).city });
}

// Listings in one city, e.g. /businesses/city/tel-aviv
export default async function CityPage({ params }: Props) {
  return <BrowseLanding slugs={{ city: (await params).city }} />;
}
