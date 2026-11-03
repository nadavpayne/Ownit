// Self-check for listing URLs and meta text: npx tsx scripts/check-seo.ts
import assert from "node:assert/strict";
import { CITY_SLUGS, getListingPath, listingWhereFromParam } from "../src/lib/seo/slugs";
import { REGIONS } from "../src/lib/regions";
import { listingMetaDescription, listingMetaTitle, toPlainText } from "../src/lib/listingMeta";
import { listingShareDescription, listingShareImage } from "../src/lib/seo/listingShare";

const id = "cmvdo4zeu000008l5vd3jqsjh";
const path = getListingPath({ id, listingNumber: 1047, category: { slug: "warehouses" }, city: { name: "פתח תקווה" } });
assert.equal(path, "/businesses/warehouses-petah-tikva-1047");
assert.deepEqual(listingWhereFromParam(path.split("/").pop()!), { listingNumber: 1047 });
assert.deepEqual(listingWhereFromParam(`warehouses-petah-tikva-${id}`), { id }); // links made before URLs used the number
assert.deepEqual(listingWhereFromParam(id), { id }); // old /businesses/{id} links
assert.equal(getListingPath({ id, listingNumber: 1047, category: { slug: "קיוסק" }, city: { name: "עיר חדשה" } }), "/businesses/business-1047");

// Every city the site knows has an English slug
for (const region of REGIONS) for (const city of region.cities) assert.ok(CITY_SLUGS[city], `missing city slug: ${city}`);

const base = { type: "SALE", status: "PUBLISHED", category: { name: "קיוסק" }, city: { name: "רמת גן" } };
const title = listingMetaTitle({ ...base, title: "קיוסק פעיל ומבוסס עם מחזור גבוה וקהל לקוחות נאמן במיקום מרכזי", description: "", price: null });
assert.ok(title.endsWith(" ברמת גן"), title);

assert.equal(toPlainText("**קיוסק** 🔥 פעיל\n\n# מחזור [גבוה](http://x)"), "קיוסק פעיל מחזור גבוה");
const desc = listingMetaDescription({ ...base, title: "x", description: "תיאור ארוך ".repeat(40), price: 420000 });
assert.ok(desc.length <= 155 && desc.includes("420,000 ₪"), desc);

// Share cards: city not repeated, "נמכר: " prefix, price first, always the 1200×630 card
const share = { ...base, title: "חנות נוחות פעילה ומבוססת", description: "מילה ".repeat(60), price: 650000, mainImageUrl: "https://x.public.blob.vercel-storage.com/a.jpg", images: [], financials: { revenueRange: null } };
assert.equal(listingMetaTitle(share), "חנות נוחות פעילה ומבוססת ברמת גן");
assert.equal(listingMetaTitle({ ...share, title: "קיוסק ברמת גן", status: "SOLD" }), "נמכר: קיוסק ברמת גן");
assert.equal(listingMetaTitle({ ...share, title: "מסעדה בלב תל אביב", city: { name: "תל אביב-יפו" } }), "מסעדה בלב תל אביב");
const shareDesc = listingShareDescription(share);
assert.ok(shareDesc.startsWith("650,000 ₪ · קיוסק · ") && shareDesc.length <= 155, shareDesc);
assert.ok(listingShareDescription({ ...share, price: null, description: "" }).startsWith("מחיר לפי פנייה"));
assert.deepEqual(listingShareImage(share, "https://s/p"), { url: "https://s/p/share-image", width: 1200, height: 630, alt: share.title });

console.log("seo checks passed");
