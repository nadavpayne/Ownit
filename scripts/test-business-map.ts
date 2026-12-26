// Self-checks for the home page's map: every city has coordinates, and markers join, split and filter as expected.
//   npm run test:business-map

import assert from "node:assert/strict";
import { cityCenter, distanceKm } from "@/lib/cityCoordinates";
import { isOnlyArea } from "@/lib/geocodeAddress";
import { EXACT_ZOOM, markersAt, searchListings, shortPrice, splitZoom, type MapListing } from "@/lib/mapMarkers";
import { REGIONS } from "@/lib/regions";
import { CITY_SLUGS } from "@/lib/seo/slugs";

for (const name of [...Object.keys(CITY_SLUGS), ...REGIONS.flatMap((r) => r.cities)]) {
  const c = cityCenter(name);
  assert.ok(c, `${name} has no coordinates`);
  assert.ok(c.lat > 29.4 && c.lat < 33.4 && c.lng > 34.2 && c.lng < 35.9, `${name} is outside Israel`);
}
assert.ok(Math.abs(distanceKm(cityCenter("תל אביב-יפו")!, cityCenter("חיפה")!) - 84) < 5, "Tel Aviv to Haifa is about 84 km");

const listing = (id: string, city: string, extra: Partial<MapListing> = {}): MapListing => ({
  id, city, path: `/businesses/${id}`, title: `עסק ${id}`, category: "קיוסק", group: "קיוסק ומינימרקט",
  price: "", priceShort: "", image: null, center: cityCenter(city)!, exact: null, ...extra,
});
const all = [
  listing("1", "תל אביב-יפו", { exact: { lat: 32.05, lng: 34.76, address: "שדרות ירושלים 57" } }),
  listing("2", "תל אביב-יפו"),
  listing("3", "גבעתיים"),
  listing("4", "חיפה", { title: "פיצריה בכרמל", category: "פיצריה" }),
];

const far = markersAt(all, 8);
assert.deepEqual(far.map((m) => [m.cities[0], m.listings.length]), [["תל אביב-יפו", 3], ["חיפה", 1]], "from far, nearby cities join under the biggest");
assert.ok(markersAt(all, 13).every((m) => m.cities.length === 1), "closer, each city is on its own");
const near = markersAt(all, EXACT_ZOOM);
assert.equal(near.filter((m) => m.kind === "pin").length, 1, "a public address gets a pin");
assert.equal(near.flatMap((m) => m.listings).length, all.length, "every listing is on the map exactly once");

const split = splitZoom(far[0], 8);
assert.ok(split && split > 8 && markersAt(far[0].listings, split).length > 1, "a joined bubble zooms to where it splits");
assert.equal(splitZoom(far[1], 8), null, "one city's bubble opens its list");
const building = { lat: 32.05, lng: 34.76, address: "קניון" };
const [mall] = markersAt([listing("5", "חולון", { exact: building }), listing("6", "חולון", { exact: building })], 15);
assert.equal(mall.listings.length, 2);
assert.equal(splitZoom(mall, 15), null, "listings at the same address open as a list");

assert.deepEqual(searchListings(all, "פיצריה חיפה").map((l) => l.id), ["4"], "every word must match");
assert.deepEqual(searchListings(all, "פיצה").map((l) => l.id), ["4"], "the map understands words like the results page (lib/textSearch)");
assert.deepEqual(searchListings(all, "ירושלים 57").map((l) => l.id), ["1"], "a public address can be searched");
assert.equal(searchListings(all, "  ").length, all.length);

assert.equal(shortPrice(14900), "14.9 אלף ₪");
assert.equal(shortPrice(620000), "620 אלף ₪");
assert.equal(shortPrice(999900), "1 מיליון ₪");
assert.equal(shortPrice(1250000), "1.25 מיליון ₪");
assert.equal(shortPrice(null), "לפי פנייה");
assert.ok(isOnlyArea("ישוביי נתבג", "יישובי נתב״ג"), "an area written as the address gets no pin");
assert.ok(!isOnlyArea("הרימון 4", "יישובי שומרון") && !isOnlyArea("קניון עזריאלי", "חולון"), "real addresses are looked up");
console.log("business-map: ok");
