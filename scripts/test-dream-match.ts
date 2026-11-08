// Self-checks for listingMatchesDream (the dream business / saved search rule).
//   npm run test:dream-match

import assert from "node:assert/strict";
import { listingMatchesDream, type DreamCriteria } from "@/lib/dreamMatch";

const any: DreamCriteria = { cityId: null, categoryId: null, groupId: null, groupSlug: null, type: null, minPrice: null, maxPrice: null };
const pizzeria = { cityId: "eilat", categoryId: "pizza", groupId: "food", type: "SALE", price: 300000 };

assert.equal(listingMatchesDream(any, pizzeria), true); // an empty search fits everything
assert.equal(listingMatchesDream({ ...any, cityId: "eilat" }, pizzeria), true);
assert.equal(listingMatchesDream({ ...any, cityId: "haifa" }, pizzeria), false);
assert.equal(listingMatchesDream({ ...any, categoryId: "cafe" }, pizzeria), false);
assert.equal(listingMatchesDream({ ...any, groupId: "food" }, pizzeria), true);
assert.equal(listingMatchesDream({ ...any, groupId: "retail" }, pizzeria), false);
assert.equal(listingMatchesDream({ ...any, type: "RENT" }, pizzeria), false);
// price range: inclusive on both ends
assert.equal(listingMatchesDream({ ...any, minPrice: 300000, maxPrice: 300000 }, pizzeria), true);
assert.equal(listingMatchesDream({ ...any, minPrice: 300001 }, pizzeria), false);
assert.equal(listingMatchesDream({ ...any, maxPrice: 299999 }, pizzeria), false);
// "מחיר לפי פנייה" only fits a search without a price range
assert.equal(listingMatchesDream(any, { ...pizzeria, price: null }), true);
assert.equal(listingMatchesDream({ ...any, maxPrice: 500000 }, { ...pizzeria, price: null }), false);
// a franchise café also fits a search on the "franchise" group
const franchiseCafe = { ...pizzeria, groupId: "food", type: "FRANCHISE" };
assert.equal(listingMatchesDream({ ...any, groupId: "fr", groupSlug: "franchise" }, franchiseCafe), true);
assert.equal(listingMatchesDream({ ...any, groupId: "fr", groupSlug: "franchise" }, pizzeria), false);

console.log("listingMatchesDream self-checks passed");
