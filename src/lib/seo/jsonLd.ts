import { absoluteUrl, CONTACT, DEFAULT_DESCRIPTION, SITE_NAME, SITE_URL, WIKIDATA_URL } from "@/lib/seo/site";
import { browsePath } from "@/lib/seo/slugs";
import type { ListingPrice } from "@/lib/format";

// schema.org objects for <script type="application/ld+json">. Plain data, no UI.

const CONTEXT = "https://schema.org";

/** One breadcrumb step: a name and a site-relative path. */
export type Crumb = { name: string; path: string };

/** BreadcrumbList from site-relative steps. */
export function breadcrumbJsonLd(crumbs: Crumb[]) {
  return {
    "@context": CONTEXT,
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: absoluteUrl(c.path) })),
  };
}

/** Category / city page: its breadcrumbs plus an ItemList of the listings shown, in order. */
export function browseJsonLd(crumbs: Crumb[], listingPaths: string[]) {
  return [
    breadcrumbJsonLd(crumbs),
    {
      "@context": CONTEXT,
      "@type": "ItemList",
      name: crumbs[crumbs.length - 1].name,
      numberOfItems: listingPaths.length,
      itemListElement: listingPaths.map((path, i) => ({ "@type": "ListItem", position: i + 1, url: absoluteUrl(path) })),
    },
  ];
}

/**
 * WebPage with its real dates. The dates live here because schema.org's Product has no
 * datePublished / dateModified. `mainEntityId` points at the page's Product, when it has one.
 */
export function webPageJsonLd(page: { url: string; name: string; datePublished?: Date; dateModified?: Date | null; mainEntityId?: string }) {
  return {
    "@context": CONTEXT,
    "@type": "WebPage",
    url: page.url,
    name: page.name,
    inLanguage: "he-IL",
    ...(page.datePublished ? { datePublished: page.datePublished.toISOString() } : {}),
    ...(page.dateModified ? { dateModified: page.dateModified.toISOString() } : {}),
    ...(page.mainEntityId ? { mainEntity: { "@id": page.mainEntityId } } : {}),
  };
}

type JsonLdListing = {
  title: string;
  status: string;
  category: { name: string; group: { name: string; slug: string } };
  price: ListingPrice;
  mainImageUrl: string | null;
  images: { url: string }[];
  createdAt: Date;
  updatedAt: Date;
};

/** The listing page's WebPage node. createdAt is the closest real publish date: approval isn't stored. */
export function listingPageJsonLd(listing: JsonLdListing, url: string) {
  return webPageJsonLd({
    url,
    name: listing.title,
    datePublished: listing.createdAt,
    dateModified: listing.updatedAt,
    ...(listing.price != null ? { mainEntityId: `${url}#product` } : {}),
  });
}

/** דף הבית › עסקים למכירה › {category group} › {listing title} */
export function listingBreadcrumbJsonLd(listing: JsonLdListing, url: string) {
  return breadcrumbJsonLd([
    { name: "דף הבית", path: "/" },
    { name: "עסקים למכירה", path: "/businesses" },
    { name: listing.category.group.name, path: browsePath({ category: listing.category.group.slug }) },
    { name: listing.title, path: url },
  ]);
}

/**
 * Product + Offer for a public listing (sold ones as SoldOut), or null when the price is
 * hidden ("מחיר לפי פנייה"): Google requires a price on an Offer, and a Product without an
 * offer fails its rich-result check, so those listings get the breadcrumbs only.
 */
export function listingProductJsonLd(listing: JsonLdListing, url: string, description: string) {
  if (listing.price == null) return null;
  const images = [listing.mainImageUrl, ...listing.images.map((i) => i.url)]
    .filter((u): u is string => !!u)
    .map((u) => absoluteUrl(u));
  return {
    "@context": CONTEXT,
    "@type": "Product",
    "@id": `${url}#product`,
    name: listing.title,
    description,
    ...(images.length ? { image: [...new Set(images)] } : {}),
    category: listing.category.name,
    offers: {
      "@type": "Offer",
      price: listing.price.toString(),
      priceCurrency: "ILS",
      availability: listing.status === "SOLD" ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
      url,
    },
  };
}

/** Organization + WebSite (with the site search) for the home page. */
export function siteJsonLd() {
  const sameAs = [CONTACT.instagramUrl, CONTACT.facebookUrl, CONTACT.linkedinUrl, WIKIDATA_URL].filter(Boolean);
  return [
    {
      "@context": CONTEXT,
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
      logo: absoluteUrl("/brand/logo.png"),
      ...(sameAs.length ? { sameAs } : {}),
      ...(CONTACT.email ? { email: CONTACT.email } : {}),
    },
    {
      "@context": CONTEXT,
      "@type": "WebSite",
      name: SITE_NAME,
      url: SITE_URL,
      inLanguage: "he-IL",
      description: DEFAULT_DESCRIPTION,
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/businesses?q={search_term_string}` },
        "query-input": "required name=search_term_string",
      },
    },
  ];
}

/** FAQPage from the same items the page shows. */
export function faqJsonLd(items: { question: string; answer: string }[]) {
  return {
    "@context": CONTEXT,
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}

/** Article for a guide page. */
export function articleJsonLd(article: { title: string; description: string; path: string; published: string; updated: string }) {
  return {
    "@context": CONTEXT,
    "@type": "Article",
    headline: article.title,
    description: article.description,
    inLanguage: "he-IL",
    datePublished: article.published,
    dateModified: article.updated,
    mainEntityOfPage: absoluteUrl(article.path),
    author: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
    publisher: { "@type": "Organization", name: SITE_NAME, logo: { "@type": "ImageObject", url: absoluteUrl("/brand/logo.png") } },
  };
}
