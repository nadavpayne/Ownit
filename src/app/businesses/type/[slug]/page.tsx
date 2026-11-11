import { TypeLanding, typeLandingMetadata } from "@/components/business/search/TypeLanding";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  return typeLandingMetadata((await params).slug);
}

// One kind of business, e.g. /businesses/type/pizzeria (only the categories in lib/seo/typePages)
export default async function TypePage({ params }: Props) {
  return <TypeLanding slug={(await params).slug} />;
}
