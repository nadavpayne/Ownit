// Google Maps JavaScript API (Places API (New) + Maps), loaded on demand in the browser.
// Used by the address field in the add-business wizard and the edit form, and the home page's map.
//
//   NEXT_PUBLIC_GOOGLE_MAPS_API_KEY  — browser key; restrict it to the site's domains and to
//                                      "Maps JavaScript API" + "Places API (New)" in Google Cloud.
//
// Without the key the address field is a plain text input (see AddressAutocomplete) and the home page has no map.

export const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

/** The parts of the Maps API this app uses (no @types/google.maps dependency). */
type LatLng = { lat: number; lng: number };
type AddressComponent = { longText: string | null; types: string[] };
type PlacePrediction = {
  mainText: { toString(): string } | null;
  secondaryText: { toString(): string } | null;
  text: { toString(): string };
  toPlace(): {
    fetchFields(options: { fields: string[] }): Promise<unknown>;
    addressComponents?: AddressComponent[];
    formattedAddress?: string | null;
    location?: { lat(): number; lng(): number } | null;
  };
};
type PlacesLibrary = {
  AutocompleteSessionToken: new () => object;
  AutocompleteSuggestion: {
    fetchAutocompleteSuggestions(request: {
      input: string;
      sessionToken: object;
      includedRegionCodes: string[];
      language: string;
    }): Promise<{ suggestions: { placePrediction: PlacePrediction | null }[] }>;
  };
};
export type MapsLibrary = {
  Map: new (el: HTMLElement, options: Record<string, unknown>) => GoogleMap;
  OverlayView: (new () => GoogleOverlay) & { preventMapHitsFrom(el: Element): void };
};
export type GoogleMap = {
  setCenter(c: LatLng): void;
  panTo(c: LatLng): void;
  setZoom(z: number): void;
  getZoom(): number | undefined;
  fitBounds(bounds: { north: number; south: number; east: number; west: number }, padding?: number): void;
  addListener(event: string, handler: () => void): { remove(): void };
};
/** Base class for drawing our own HTML on the map: subclasses fill in onAdd, draw and onRemove. */
export type GoogleOverlay = {
  onAdd(): void;
  draw(): void;
  onRemove(): void;
  setMap(map: GoogleMap | null): void;
  getPanes(): { overlayMouseTarget: HTMLElement } | null;
  getProjection(): { fromLatLngToDivPixel(p: unknown): { x: number; y: number } | null } | undefined;
};
export type CoreLibrary = { LatLng: new (p: LatLng) => object; ControlPosition: { LEFT_BOTTOM: number } };
export type MarkerLibrary = {
  Marker: new (options: Record<string, unknown>) => { setPosition(p: LatLng): void; setMap(m: unknown): void };
};

declare global {
  interface Window {
    google?: { maps?: { importLibrary(name: string): Promise<unknown> } };
    __ownitMapsReady?: () => void;
    /** Google calls this when it rejects the key (wrong key, domain or billing) */
    gm_authFailure?: () => void;
  }
}

let loading: Promise<void> | null = null;

/** Loads the Maps JS bootstrap once (Hebrew, Israel region); later calls reuse it. */
export function loadGoogleMaps(): Promise<void> {
  if (!GOOGLE_MAPS_API_KEY) return Promise.reject(new Error("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is not set"));
  loading ??= new Promise((resolve, reject) => {
    window.__ownitMapsReady = () => resolve();
    const params = new URLSearchParams({
      key: GOOGLE_MAPS_API_KEY,
      v: "weekly",
      loading: "async",
      language: "he",
      region: "IL",
      callback: "__ownitMapsReady",
    });
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?${params}`;
    script.async = true;
    script.onerror = () => {
      loading = null;
      reject(new Error("Google Maps failed to load"));
    };
    document.head.appendChild(script);
  });
  return loading;
}

/** Returns one Maps library (e.g. "places", "maps", "marker") after the bootstrap loaded. */
export async function importLibrary<T>(name: string): Promise<T> {
  await loadGoogleMaps();
  return (await window.google!.maps!.importLibrary(name)) as T;
}

/** A fresh Places session token: suggestions + the final pick bill as one session. */
export async function newSessionToken(): Promise<object> {
  const { AutocompleteSessionToken } = await importLibrary<PlacesLibrary>("places");
  return new AutocompleteSessionToken();
}

export type AddressSuggestion = { main: string; secondary: string; prediction: PlacePrediction };

/** Address suggestions in Israel for what the user typed, biased to the chosen city when given. */
export async function fetchAddressSuggestions(input: string, sessionToken: object, cityName?: string): Promise<AddressSuggestion[]> {
  const { AutocompleteSuggestion } = await importLibrary<PlacesLibrary>("places");
  const query = cityName && !input.includes(cityName) ? `${input}, ${cityName}` : input;
  const { suggestions } = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
    input: query,
    sessionToken,
    includedRegionCodes: ["il"],
    language: "he",
  });
  return suggestions
    .map((s) => s.placePrediction)
    .filter((p): p is PlacePrediction => p !== null)
    .map((p) => ({
      main: p.mainText?.toString() ?? p.text.toString(),
      secondary: p.secondaryText?.toString() ?? "",
      prediction: p,
    }));
}

export type ResolvedAddress = { street: string; location: LatLng | null };

/** Fetches the picked place: "street number" for the form field, and its coordinates for the map. */
export async function resolveAddress(suggestion: AddressSuggestion): Promise<ResolvedAddress> {
  const place = suggestion.prediction.toPlace();
  await place.fetchFields({ fields: ["addressComponents", "formattedAddress", "location"] });
  return {
    street: streetFromComponents(place.addressComponents ?? []) ?? suggestion.main,
    location: place.location ? { lat: place.location.lat(), lng: place.location.lng() } : null,
  };
}

/** "הרצל 12" from the place's components; null when the place has no street. */
export function streetFromComponents(components: AddressComponent[]): string | null {
  const part = (type: string) => components.find((c) => c.types.includes(type))?.longText ?? "";
  const route = part("route");
  if (!route) return null;
  return [route, part("street_number")].filter(Boolean).join(" ");
}
