import { unstable_cache } from "next/cache";
import { cityCenter, distanceKm, type LatLng } from "@/lib/cityCoordinates";
import { GOOGLE_MAPS_API_KEY } from "@/lib/googleMaps";
import { SITE_URL } from "@/lib/seo/site";

// Where a listing's public address is, for the home page's map. Uses Places API (New), which the site's
// browser key already allows for the address field, so no second key is needed. The key is restricted to
// the site's domain, hence the Referer.

const THIRTY_DAYS = 30 * 24 * 60 * 60; // the longest Google's terms allow keeping coordinates
/** Further than this from the city's center, the address was misread */
const MAX_KM_FROM_CITY = 20;
/** Results that are only a street, a neighborhood or a city, not a place on it */
const VAGUE_TYPES = ["route", "locality", "sublocality", "neighborhood", "administrative_area_level_1", "administrative_area_level_2", "country"];

type SearchTextResponse = { places?: { location?: { latitude: number; longitude: number }; types?: string[] }[] };

// Throws on failure, so an outage is never cached as "not found"
const lookUp = unstable_cache(
  async (address: string, city: string): Promise<LatLng | null> => {
    const center = cityCenter(city);
    if (!center) return null;
    const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": GOOGLE_MAPS_API_KEY!,
        "X-Goog-FieldMask": "places.location,places.types",
        Referer: `${SITE_URL}/`,
      },
      body: JSON.stringify({
        textQuery: `${address}, ${city}`,
        languageCode: "he",
        regionCode: "IL",
        pageSize: 1,
        locationBias: { circle: { center: { latitude: center.lat, longitude: center.lng }, radius: 10_000 } },
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`Places HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const place = ((await res.json()) as SearchTextResponse).places?.[0];
    if (!place?.location || place.types?.some((t) => VAGUE_TYPES.includes(t))) return null;
    const found = { lat: place.location.latitude, lng: place.location.longitude };
    return distanceKm(found, center) <= MAX_KM_FROM_CITY ? found : null;
  },
  ["geocode-address-v1"],
  { revalidate: THIRTY_DAYS }
);

/** In an "יישובי …" area, an address with no number is only the area again: "ישוביי נתבג" came back as the airport. */
export function isOnlyArea(address: string, city: string): boolean {
  return city.startsWith("יישובי ") && !/\d/.test(address);
}

/** The address's coordinates, or null (no key, not found, too vague, Google unavailable): show it at its city then. */
export async function geocodeAddress(address: string, city: string): Promise<LatLng | null> {
  if (!GOOGLE_MAPS_API_KEY || isOnlyArea(address, city)) return null;
  try {
    return await lookUp(address, city);
  } catch (error) {
    console.error("[geocode-address]", error);
    return null;
  }
}
