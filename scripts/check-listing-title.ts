// Self-check for listing page titles: npx tsx scripts/check-listing-title.ts
import assert from "node:assert/strict";
import { listingMetaTitle } from "../src/lib/listingMeta";

const base = { description: "", price: null, category: { name: "מכולת" }, financials: null };
const t = (title: string, city: string, type = "SALE", status = "PUBLISHED") =>
  listingMetaTitle({ ...base, title, type, status, city: { name: city } } as Parameters<typeof listingMetaTitle>[0]);

assert.equal(t("חנות אוטונומית ללא עובדים", "תל אביב-יפו"), "חנות אוטונומית ללא עובדים למכירה בתל אביב-יפו");
assert.equal(t("פיצרייה רווחית בכפר סבא", "כפר סבא"), "פיצרייה רווחית בכפר סבא למכירה"); // city already named
assert.equal(t("קיוסק למכירה ברמת גן", "רמת גן"), "קיוסק למכירה ברמת גן"); // already says it
assert.equal(t("פודטראק בחולון", "חולון", "PARTNERSHIP"), "פודטראק בחולון"); // not a sale
assert.equal(t("חנות ברמת גן", "רמת גן", "RENT"), "חנות ברמת גן");
assert.equal(t("בר פעיל", "תל אביב-יפו", "SALE", "SOLD"), "נמכר: בר פעיל בתל אביב-יפו");
const long = t("מסעדה איטלקית מצליחה עם קהל קבוע וחוזה שכירות ארוך במרכז העיר", "חיפה");
assert.ok(long.endsWith(" למכירה בחיפה") && long.length <= 52, long);
console.log("listing title checks passed");
