import { absoluteUrl, DEFAULT_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/seo/site";
import type { ListingPrice } from "@/lib/format";

// schema.org objects for <script type="application/ld+json">. Plain data, no UI.

type JsonLdListing = {
  title: string;
  categoryId: string;
  category: { name: string };
  price: ListingPrice;
  mainImageUrl: string | null;
  images: { url: string }[];
};

/** דף הבית › {category} › {listing title} */
export function listingBreadcrumbJsonLd(listing: JsonLdListing, url: string) {
  const items = [
    { name: "דף הבית", item: SITE_URL },
    { name: listing.category.name, item: absoluteUrl(`/businesses?categoryId=${listing.categoryId}`) },
    { name: listing.title, item: url },
  ];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, ...it })),
  };
}

/** Product + Offer for a live listing, or null when the price is hidden (an Offer needs one). */
export function listingProductJsonLd(listing: JsonLdListing, url: string, description: string) {
  if (listing.price == null) return null;
  const images = [listing.mainImageUrl, ...listing.images.map((i) => i.url)]
    .filter((u): u is string => !!u)
    .map((u) => absoluteUrl(u));
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: listing.title,
    description,
    ...(images.length ? { image: [...new Set(images)] } : {}),
    category: listing.category.name,
    offers: {
      "@type": "Offer",
      price: listing.price.toString(),
      priceCurrency: "ILS",
      availability: "https://schema.org/InStock",
      url,
    },
  };
}

/** Organization + WebSite for the home page. */
export function siteJsonLd() {
  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
      logo: absoluteUrl("/brand/logo.png"),
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_NAME,
      url: SITE_URL,
      inLanguage: "he-IL",
      description: DEFAULT_DESCRIPTION,
    },
  ];
}
