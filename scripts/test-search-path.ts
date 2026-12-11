// Self-checks for searchPath: which URL a search goes to (clean category / city page or /businesses?…).
//   npm run test:search-path

import assert from "node:assert/strict";
import { parseSearchParams, searchPath } from "@/lib/businessSearch";

const groups = { g1: "restaurants" };
const cities = { c1: "tel-aviv" };
const path = (params: Record<string, string>) => searchPath(parseSearchParams(params), groups, cities);

// Only a category and/or a city: the clean pages
assert.equal(path({}), "/businesses");
assert.equal(path({ category: "g1" }), "/businesses/category/restaurants");
assert.equal(path({ city: "c1" }), "/businesses/city/tel-aviv");
assert.equal(path({ category: "g1", city: "c1" }), "/businesses/category/restaurants/tel-aviv");

// Anything else on top keeps the query string, so no filter is dropped
assert.equal(path({ category: "g1", price: "0-100000" }), "/businesses?category=g1&price=0-100000");
assert.equal(path({ category: "g1", sort: "price_asc" }), "/businesses?category=g1&sort=price_asc");
assert.equal(path({ category: "g1", q: "פיצה" }), `/businesses?q=${encodeURIComponent("פיצה")}&category=g1`);
assert.equal(path({ region: "CENTER" }), "/businesses?region=CENTER");
// A city wins over a region (parseSearchParams drops the region), so this is a city page
assert.equal(path({ city: "c1", region: "CENTER" }), "/businesses/city/tel-aviv");

// An id without a known slug can't have a clean page
assert.equal(path({ category: "unknown" }), "/businesses?category=unknown");
assert.equal(path({ category: "g1", city: "no-slug" }), "/businesses?city=no-slug&category=g1");

// The without-broker filter survives the round trip, and keeps a search off the clean pages
assert.equal(path({ city: "c1", broker: "direct" }), "/businesses?city=c1&broker=direct");
assert.equal(path({ broker: "other" }), "/businesses");

console.log("searchPath self-checks passed");
