import { formatNumber, PRICE_ON_REQUEST, type ListingPrice } from "@/lib/format";
import { REVENUE_RANGE_LABELS, type RevenueRangeValue } from "@/lib/financials";
import { toPlainText, truncateWords } from "@/lib/listingMeta";

// What a shared listing link unfurls into on Facebook / WhatsApp: the one-line description
// (price first) and the image. The share title is listingMetaTitle, same as <title>.

type ShareListing = {
  title: string;
  description: string;
  type: string;
  status: string;
  price: ListingPrice;
  category: { name: string };
  city: { name: string };
  financials?: { revenueRange: RevenueRangeValue | null } | null;
};

const DESCRIPTION_MAX = 155;

/** "650,000 ₪ · מחזור שנתי: 2–4 מיליון ₪ · קיוסק · {start of the description}", at most ~155 characters. */
export function listingShareDescription(b: ShareListing): string {
  const price = b.price == null ? PRICE_ON_REQUEST : `${formatNumber(b.price.toString())} ₪${b.type === "RENT" ? " לחודש" : ""}`;
  const revenue = b.financials?.revenueRange ? `מחזור שנתי: ${REVENUE_RANGE_LABELS[b.financials.revenueRange]}` : null;
  const head = [price, revenue, b.category.name].filter(Boolean).join(" · ");
  const room = DESCRIPTION_MAX - head.length - 3;
  const text = toPlainText(b.description);
  // Too little room left for a meaningful snippet: the facts alone read better
  return text && room >= 20 ? `${head} · ${truncateWords(text, room)}` : head;
}

/**
 * The listing's share card from ./share-image (1200×630 JPEG, the seller's photo inside).
 * Not the raw photo: uploads can be large or portrait, and WhatsApp drops images over ~300KB.
 */
export function listingShareImage(b: Pick<ShareListing, "title">, pageUrl: string) {
  return { url: `${pageUrl}/share-image`, width: 1200, height: 630, alt: b.title };
}
