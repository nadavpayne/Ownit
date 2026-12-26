// What the home page's map shows at each zoom level. Pure, so scripts/test-business-map.ts can check it.
// - From far: one bubble per city with everything in it; bubbles that would overlap join into one.
// - From EXACT_ZOOM: listings with a public address get their own pin, and the city's bubble keeps the rest.
import type { LatLng } from "@/lib/cityCoordinates";

/** One listing as the browser gets it. `exact` is set only when the seller shows the address publicly. */
export type MapListing = {
  id: string;
  path: string;
  title: string;
  category: string;
  group: string;
  city: string;
  price: string;
  /** Short price for the pin: "620 אלף ₪" */
  priceShort: string;
  image: string | null;
  /** The city's center */
  center: LatLng;
  exact: (LatLng & { address: string }) | null;
};

export type MapMarker = LatLng & {
  key: string;
  /** "city": a bubble of one or more cities. "pin": one or more exact addresses. */
  kind: "city" | "pin";
  /** The cities in it, the one with the most listings first */
  cities: string[];
  listings: MapListing[];
};

export const EXACT_ZOOM = 13;
export const MAX_ZOOM = 18;
/** Markers closer than this on screen (sideways and up-down) join into one: about the size of a bubble with its label, and of a pin */
const JOIN_PX = { city: { x: 96, y: 62 }, pin: { x: 72, y: 34 } };

/** Web Mercator position in screen pixels at a zoom level. */
function toPixels({ lat, lng }: LatLng, zoom: number) {
  const size = 256 * 2 ** zoom;
  const sin = Math.sin((lat * Math.PI) / 180);
  return { x: ((lng + 180) / 360) * size, y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size };
}

/** Joins markers of one kind that would overlap, the biggest first; each keeps the biggest one's place. */
function joinNear(markers: MapMarker[], zoom: number): MapMarker[] {
  const out: MapMarker[] = [];
  for (const marker of [...markers].sort((a, b) => b.listings.length - a.listings.length)) {
    const p = toPixels(marker, zoom);
    const near = out.find((other) => {
      const q = toPixels(other, zoom);
      return Math.abs(p.x - q.x) < JOIN_PX[marker.kind].x && Math.abs(p.y - q.y) < JOIN_PX[marker.kind].y;
    });
    if (near) {
      near.listings.push(...marker.listings);
      near.cities.push(...marker.cities.filter((c) => !near.cities.includes(c)));
    } else out.push({ ...marker, listings: [...marker.listings], cities: [...marker.cities] });
  }
  return out;
}

export function markersAt(listings: MapListing[], zoom: number): MapMarker[] {
  const cities = new Map<string, MapMarker>();
  const pins: MapMarker[] = [];
  for (const listing of listings) {
    if (listing.exact && zoom >= EXACT_ZOOM) {
      const { lat, lng } = listing.exact;
      pins.push({ key: `pin:${listing.id}`, kind: "pin", lat, lng, cities: [listing.city], listings: [listing] });
      continue;
    }
    const city = cities.get(listing.city);
    if (city) city.listings.push(listing);
    else cities.set(listing.city, { key: `city:${listing.city}`, kind: "city", ...listing.center, cities: [listing.city], listings: [listing] });
  }
  return [...joinNear([...cities.values()], zoom), ...joinNear(pins, zoom)];
}

/**
 * How close to zoom when a joined marker is tapped: at least two steps, and until it comes apart.
 * Null when it never does (one city, one building): its listings open as a list.
 */
export function splitZoom(marker: MapMarker, zoom: number): number | null {
  // One city's bubble opens its list; it isn't "joined" even though pins come out of it further in
  if (marker.kind === "city" && marker.cities.length === 1) return null;
  for (let z = zoom + 1; z <= MAX_ZOOM; z++) {
    if (markersAt(marker.listings, z).length > 1) return Math.min(Math.max(z, zoom + 2), MAX_ZOOM);
  }
  return null;
}

/** Listings with every word of the search in their title, field, city or public address. */
export function searchListings(listings: MapListing[], query: string): MapListing[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return listings;
  return listings.filter((l) => {
    const text = [l.title, l.category, l.group, l.city, l.exact?.address ?? ""].join(" ").toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

/** A price short enough for a pin: 14900 → "14.9 אלף ₪", 1250000 → "1.25 מיליון ₪". */
export function shortPrice(price: number | null): string {
  if (price == null) return "לפי פנייה";
  if (price >= 999_500) return `${Number((price / 1_000_000).toFixed(2))} מיליון ₪`;
  if (price >= 1000) return `${Number((price / 1000).toFixed(price < 100_000 ? 1 : 0))} אלף ₪`;
  return `${price} ₪`;
}
