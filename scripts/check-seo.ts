// Self-check for listing URLs and meta text: npx tsx scripts/check-seo.ts
import assert from "node:assert/strict";
import { CITY_SLUGS, getListingPath, listingIdFromParam } from "../src/lib/seo/slugs";
import { REGIONS } from "../src/lib/regions";
import { listingMetaDescription, listingMetaTitle, toPlainText } from "../src/lib/listingMeta";
import { listingShareDescription, listingShareImage } from "../src/lib/seo/listingShare";

const id = "cmvdo4zeu000008l5vd3jqsjh";
const path = getListingPath({ id, category: { slug: "warehouses" }, city: { name: "פתח תקווה" } });
assert.equal(path, `/businesses/warehouses-petah-tikva-${id}`);
assert.equal(listingIdFromParam(path.split("/").pop()!), id);
assert.equal(listingIdFromParam(id), id); // old /businesses/{id} links
assert.equal(getListingPath({ id, category: { slug: "קיוסק" }, city: { name: "עיר חדשה" } }), `/businesses/business-${id}`);

// Every city the site knows has an English slug
for (const region of REGIONS) for (const city of region.cities) assert.ok(CITY_SLUGS[city], `missing city slug: ${city}`);

const base = { type: "SALE", status: "PUBLISHED", category: { name: "קיוסק" }, city: { name: "רמת גן" } };
const title = listingMetaTitle({ ...base, title: "קיוסק פעיל ומבוסס עם מחזור גבוה וקהל לקוחות נאמן במיקום מרכזי", description: "", price: null });
assert.ok(title.endsWith(" ברמת גן"), title);

assert.equal(toPlainText("**קיוסק** 🔥 פעיל\n\n# מחזור [גבוה](http://x)"), "קיוסק פעיל מחזור גבוה");
const desc = listingMetaDescription({ ...base, title: "x", description: "תיאור ארוך ".repeat(40), price: 420000 });
assert.ok(desc.length <= 155 && desc.includes("420,000 ₪"), desc);

// Share cards: city not repeated, "נמכר: " prefix, price first, stock photos → branded card
const share = { ...base, title: "חנות נוחות פעילה ומבוססת", description: "מילה ".repeat(60), price: 650000, mainImageUrl: "https://x.public.blob.vercel-storage.com/a.jpg", images: [], financials: { revenueRange: null } };
assert.equal(listingMetaTitle(share), "חנות נוחות פעילה ומבוססת ברמת גן");
assert.equal(listingMetaTitle({ ...share, title: "קיוסק ברמת גן", status: "SOLD" }), "נמכר: קיוסק ברמת גן");
assert.equal(listingMetaTitle({ ...share, title: "מסעדה בלב תל אביב", city: { name: "תל אביב-יפו" } }), "מסעדה בלב תל אביב");
const shareDesc = listingShareDescription(share);
assert.ok(shareDesc.startsWith("650,000 ₪ · קיוסק · ") && shareDesc.length <= 155, shareDesc);
assert.ok(listingShareDescription({ ...share, price: null, description: "" }).startsWith("מחיר לפי פנייה"));
assert.equal(listingShareImage(share, "https://s/p").url, "https://x.public.blob.vercel-storage.com/a.jpg");
assert.equal(listingShareImage({ ...share, mainImageUrl: "/images/illustrative/cafe.jpg" }, "https://s/p").url, "https://s/p/share-image");
assert.equal(listingShareImage({ ...share, mainImageUrl: null }, "https://s/p").url, "https://s/p/share-image");

console.log("seo checks passed");
