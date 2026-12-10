// Self-checks for the category / city page copy: <title>, the H2 over the results, and the
// intro's price sentence.
//   npm run test:browse-copy

import assert from "node:assert/strict";
import { formatPrice } from "@/lib/format";

// browse.ts loads the Prisma client, which needs a URL; nothing here queries the database
process.env.DATABASE_URL ??= "postgresql://unused@localhost/unused";

(async () => {
const { browseIntro, browseResultsHeading, browseTitle } = await import("@/lib/browse");

const netanya = { city: { name: "נתניה" } };
const restaurants = { group: { name: "מסעדנות", slug: "restaurants" } };
const kiosks = { group: { name: "קיוסק ומינימרקט", slug: "kiosk-minimarket" } };

// <title>: the heading itself; the restaurants page has its own (no owners-only promise since 08.12.2026)
assert.equal(browseTitle(netanya), "עסקים למכירה בנתניה");
assert.equal(browseTitle(restaurants), "מסעדות למכירה – מסעדה, בית קפה או פיצרייה בכל הארץ");
assert.equal(browseTitle({ ...restaurants, ...netanya }), "מסעדות ובתי קפה למכירה בנתניה");

// H2 over the results
assert.equal(browseResultsHeading(netanya, 0), undefined);
assert.equal(browseResultsHeading(netanya, 1), "עסק אחד למכירה בנתניה");
assert.equal(browseResultsHeading(netanya, 12), "12 עסקים למכירה בנתניה");
assert.equal(browseResultsHeading({ ...restaurants, ...netanya }, 8), "8 מסעדות ובתי קפה למכירה בנתניה");
assert.equal(browseResultsHeading({ ...kiosks, ...netanya }, 4), "4 קיוסקים ומינימרקטים למכירה בנתניה");
assert.equal(browseResultsHeading(kiosks, 1), "עסק אחד למכירה בתחום קיוסק ומינימרקט");

// Intro: an office building is left out of the range, and alone it gives no price sentence
const sale = (price: number | null, slug = "kiosk") => ({ price, type: "SALE", category: { slug } });
const mixed = browseIntro(netanya, [sale(250000), sale(45000000, "offices"), sale(940000)]);
assert.ok(mixed.includes(`נעים בין ${formatPrice(250000)} ל-${formatPrice(940000)}`), mixed);
assert.doesNotMatch(mixed, /45,000,000|שהמחיר שלהם מפורסם/);
assert.ok(mixed.includes("3 עסקים למכירה ולמסירה בנתניה"), mixed);
assert.doesNotMatch(browseIntro(netanya, [sale(45000000, "offices"), sale(null)]), /המחיר/);

console.log("browse copy self-checks passed");
})();
