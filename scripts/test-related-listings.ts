// Self-check for the related-listings ranking: npx tsx scripts/test-related-listings.ts
import assert from "node:assert/strict";
import { rankRelatedListings, type RankableListing } from "../src/lib/listings/rankRelatedListings";

/** A listing with sensible defaults; override what the case needs. */
function l(id: string, over: Partial<RankableListing> = {}): RankableListing {
  return { id, type: "SALE", categoryId: "cafe", cityId: "ta", city: { name: "תל אביב-יפו" }, price: 100, createdAt: new Date(0), ...over };
}

const current = l("me");
const ctx = { current, regionCities: new Set(["תל אביב-יפו", "רמת גן"]) };
const rg = { cityId: "rg", city: { name: "רמת גן" } };
const far = { cityId: "bs", city: { name: "באר שבע" } };

const ranked = rankRelatedListings(
  [
    l("me"), // the current listing: excluded
    l("rent", { type: "RENT" }), // other deal type: excluded
    l("t5", { categoryId: "gym", ...far }),
    l("t4", { categoryId: "gym", ...rg, price: 140 }),
    l("t4-far", { categoryId: "gym", ...far, price: 120 }), // price ok but other region → tier 5
    l("t3", { ...far }),
    l("t2", { ...rg }),
    l("t1-far-price", { price: 300 }),
    l("t1-close", { price: 110 }),
    l("t1-featured", { price: 900, isFeatured: true }),
    l("t1-close", { price: 110 }), // duplicate
  ],
  ctx
);

assert.deepEqual(
  ranked.map((r) => `${r.listing.id}:${r.tier}`),
  ["t1-featured:1", "t1-close:1", "t1-far-price:1", "t2:2", "t3:3", "t4:4", "t5:5", "t4-far:5"]
);

// No price on the current listing: tier 4 is skipped, price closeness is ignored
const noPrice = rankRelatedListings([l("x", { categoryId: "gym", ...rg, price: 100 })], { ...ctx, current: l("me", { price: null }) });
assert.equal(noPrice[0].tier, 5);

// Capped at 8
assert.equal(rankRelatedListings(Array.from({ length: 20 }, (_, i) => l(`n${i}`)), ctx).length, 8);

console.log("related listings ranking: ok");
