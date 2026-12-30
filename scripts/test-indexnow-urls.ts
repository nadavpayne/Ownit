// Self-checks for the category / city pages IndexNow is told about with a listing change:
// only the listing's own browse pages, and only those with enough live listings to be indexed.
//   npm run test:indexnow-urls

import assert from "node:assert/strict";

// browse.ts loads the Prisma client, which needs a URL; nothing here queries the database
process.env.DATABASE_URL ??= "postgresql://unused@localhost/unused";

(async () => {
const { indexableBrowsePaths, listingBrowsePages } = await import("@/lib/seo/browsePages");

const listing = (group: string, city: string, type = "SALE", category = "restaurant") => ({ type, category: { slug: category, group: { slug: group } }, city: { name: city } });
const cafeTlv = listing("restaurants", "תל אביב-יפו");

// Every page a listing shows on; a franchise also shows on the franchise pages; a city without a slug has no city pages
assert.deepEqual(listingBrowsePages(cafeTlv).map((p) => p.path), [
  "/businesses/city/tel-aviv",
  "/businesses/category/restaurants",
  "/businesses/category/restaurants/tel-aviv",
]);
assert.equal(listingBrowsePages(listing("restaurants", "תל אביב-יפו", "FRANCHISE")).length, 5);
assert.deepEqual(listingBrowsePages(listing("restaurants", "עיר בלי סלאג")).map((p) => p.path), ["/businesses/category/restaurants"]);

// Nothing else live: no landing page is indexable, so only the listing URL would be sent
assert.deepEqual(indexableBrowsePaths(cafeTlv, []), []);
// Two live in Tel Aviv restaurants: city and category pages qualify (2), category+city doesn't (needs 3)
assert.deepEqual(indexableBrowsePaths(cafeTlv, [cafeTlv, cafeTlv]), ["/businesses/city/tel-aviv", "/businesses/category/restaurants"]);
assert.equal(indexableBrowsePaths(cafeTlv, [cafeTlv, cafeTlv, cafeTlv]).length, 3);
// Listings elsewhere don't count toward this listing's pages
assert.deepEqual(indexableBrowsePaths(cafeTlv, [cafeTlv, listing("kiosks", "חיפה")]), []);

// The Sharon page counts the listings of all its cities; Tel Aviv isn't one of them
const netanya = listing("kiosks", "נתניה");
assert.ok(indexableBrowsePaths(netanya, [netanya, listing("restaurants", "רעננה")]).includes("/businesses/area/sharon"));
assert.ok(!indexableBrowsePaths(netanya, [netanya, cafeTlv]).includes("/businesses/area/sharon"));
assert.ok(!listingBrowsePages(cafeTlv).some((p) => p.path === "/businesses/area/sharon"));

// A category with a type page adds it (min 2); the bakery page counts both its categories (מאפייה, בורקס)
const bakery = listing("restaurants", "רעננה", "SALE", "bakery");
const bourekas = listing("restaurants", "הרצליה", "SALE", "bourekas");
assert.ok(listingBrowsePages(bakery).some((p) => p.path === "/businesses/type/bakery" && p.min === 2));
assert.ok(!indexableBrowsePaths(bakery, [bakery]).includes("/businesses/type/bakery"));
assert.ok(indexableBrowsePaths(bakery, [bakery, bourekas]).includes("/businesses/type/bakery"));

console.log("IndexNow URL self-checks passed");
})();
