// Self-checks for priceStats (the price facts on category / city pages).
//   npm run test:price-stats

import assert from "node:assert/strict";
import { priceStats } from "@/lib/priceStats";

const sale = (price: number | null) => ({ price, type: "SALE" });

assert.equal(priceStats([]), null);
assert.equal(priceStats([sale(null), { price: 25000, type: "RENT" }]), null); // hidden price and rent don't count
assert.deepEqual(priceStats([sale(300000)]), { priced: 1, min: 300000, max: 300000, median: 300000 });
assert.deepEqual(priceStats([sale(500000), sale(100000), sale(300000)]), { priced: 3, min: 100000, max: 500000, median: 300000 });
assert.deepEqual(priceStats([sale(400000), sale(100000), sale(null), sale(200000), sale(300000)]), { priced: 4, min: 100000, max: 400000, median: 250000 });
// Real estate (an office building) doesn't stretch the business price range
const offices = { price: 45000000, type: "SALE", category: { slug: "offices" } };
assert.deepEqual(priceStats([sale(100000), offices, sale(300000)]), { priced: 2, min: 100000, max: 300000, median: 200000 });
assert.equal(priceStats([offices, { ...offices, category: { slug: "warehouses" } }]), null);

console.log("priceStats self-checks passed");
