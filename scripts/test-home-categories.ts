// Self-checks for the order of the home page's category row.
//   npm run test:home-categories

import assert from "node:assert/strict";
import { homeCategoryOrder } from "@/lib/homeCategories";

const groups = ["franchise", "digital-software", "restaurants", "kiosk-minimarket", "business-opportunities"].map((slug) => ({ slug }));
const listings = (slug: string, count: number, type = "SALE") =>
  Array.from({ length: count }, () => ({ type, category: { group: { slug } } }));
const order = (rows: ReturnType<typeof listings>) => homeCategoryOrder(groups, rows).map((g) => g.slug);

assert.deepEqual(
  order([...listings("business-opportunities", 5), ...listings("restaurants", 9), ...listings("digital-software", 2)]),
  ["kiosk-minimarket", "restaurants", "business-opportunities", "franchise", "digital-software"],
  "kiosks, restaurants, the busiest other group, then the rest as they came",
);
assert.equal(order([...listings("digital-software", 2), ...listings("restaurants", 3, "FRANCHISE")])[2], "franchise", "a franchise café counts for franchise too");
assert.deepEqual(
  order([]),
  ["kiosk-minimarket", "restaurants", "franchise", "digital-software", "business-opportunities"],
  "no listings: nothing is lost",
);

console.log("home categories: ok");
