// Self-checks for the Ownit business index (lib/marketIndex).
//   npm run test:market-index

import assert from "node:assert/strict";
import { byGroup, byRegion, indexRow, median, type IndexListing } from "@/lib/marketIndex";

const listing = (over: Partial<IndexListing>): IndexListing => ({
  price: 300000,
  type: "SALE",
  category: { slug: "kiosk" },
  group: { name: "קיוסקים", slug: "kiosks" },
  city: "תל אביב-יפו",
  annualRevenue: null,
  monthlyProfit: null,
  ...over,
});

// Medians need MIN_SAMPLE (3) values
assert.equal(median([1, 2]), null);
assert.equal(median([3, 1, 2]), 2);
assert.equal(median([4, 1, 3, 2]), 2.5);

// Price median ignores hidden prices, rentals and real estate; listings still counts them all
const row = indexRow("x", [
  listing({ price: 100000 }),
  listing({ price: 200000 }),
  listing({ price: 900000 }),
  listing({ price: null }),
  listing({ price: 20000, type: "RENT" }),
  listing({ price: 45000000, category: { slug: "offices" } }),
]);
assert.equal(row.listings, 6);
assert.equal(row.medianPrice, 200000);

// Too few priced listings: no median rather than one listing's price
assert.equal(indexRow("x", [listing({}), listing({})]).medianPrice, null);

// Multiple = price / (monthly profit × 12), median of the listings that have both, one decimal
const multiple = indexRow("x", [
  listing({ price: 240000, monthlyProfit: 10000 }), // 2.0
  listing({ price: 360000, monthlyProfit: 10000 }), // 3.0
  listing({ price: 300000, monthlyProfit: 10000 }), // 2.5
  listing({ price: 300000 }), // no public profit: left out
]);
assert.equal(multiple.medianMultiple, 2.5);
assert.equal(indexRow("x", [listing({ annualRevenue: 1 }), listing({ annualRevenue: 2 }), listing({ annualRevenue: 3 })]).medianRevenue, 2);

// Grouping: groups by slug, most listings first; regions skip empty ones
const groups = byGroup([listing({}), listing({ group: { name: "מסעדות", slug: "food" } }), listing({})]);
assert.deepEqual(groups.map((g) => [g.slug, g.listings]), [["kiosks", 2], ["food", 1]]);
const regions = byRegion([listing({ city: "חיפה" }), listing({}), listing({ city: "לא עיר" })]);
assert.deepEqual(regions.map((r) => [r.label, r.listings]), [["צפון", 1], ["מרכז", 1]]);

console.log("marketIndex self-checks passed");
