"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  importLibrary,
  type CoreLibrary,
  type GoogleMap,
  type GoogleOverlay,
  type MapsLibrary,
} from "@/lib/googleMaps";
import { EXACT_ZOOM, MAX_ZOOM, markersAt, searchListings, splitZoom, type MapListing, type MapMarker } from "@/lib/mapMarkers";
import { cityPath } from "@/lib/seo/slugs";

/** From Be'er Sheva to the northern border, where nearly all listings are; Eilat is a drag away */
const START = { center: { lat: 32.12, lng: 35.0 }, zoom: 8 };
const SEARCH_DELAY_MS = 350;

/** Google's regular map without other shops' icons and bus stops, which would compete with the listings */
const MAP_STYLES = [
  { featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] },
  { featureType: "transit", elementType: "labels", stylers: [{ visibility: "off" }] },
];

/** The markers on the map: `show` replaces them all. */
type MarkerLayer = { show(markers: MapMarker[], selectedKey: string | null): void };

type Opened = { key: string | null; title: string; city: string | null; listings: MapListing[] };

const countLabel = (n: number) => (n === 1 ? "עסק אחד" : `${n} עסקים`);

/**
 * Live Google map of the listings: a bubble per city, and a price pin for each public address once
 * zoomed in (lib/mapMarkers). A tap opens the listings there; the search filters the map.
 * Google is only loaded when the visitor scrolls near it: every load counts towards the bill.
 */
export function BusinessMap({ listings }: { listings: MapListing[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<{ map: GoogleMap; layer: MarkerLayer } | null>(null);
  const [failed, setFailed] = useState(false);
  const [zoom, setZoom] = useState(START.zoom);
  const [query, setQuery] = useState("");
  const [opened, setOpened] = useState<Opened | null>(null);

  const results = useMemo(() => searchListings(listings, query), [listings, query]);
  const markers = useMemo(() => markersAt(results, zoom), [results, zoom]);

  // The layer lives outside React: it calls whatever this holds at the time of the tap
  const onMarkerRef = useRef<(marker: MapMarker) => void>(() => {});
  useEffect(() => {
    onMarkerRef.current = (marker) => {
      if (!map) return;
      const closer = splitZoom(marker, zoom);
      map.map.panTo(marker);
      if (closer) {
        setOpened(null);
        map.map.setZoom(closer);
        return;
      }
      const single = marker.cities.length === 1 ? marker.cities[0] : null;
      // A city's own list has everything in it, also what already has a pin of its own
      const inCity = marker.kind === "city" && single ? results.filter((l) => l.city === single) : marker.listings;
      if (marker.kind === "city" && zoom < EXACT_ZOOM) map.map.setZoom(EXACT_ZOOM);
      setOpened({
        key: marker.key,
        title: marker.kind === "city" ? `${countLabel(inCity.length)} ב${single ?? "אזור"}` : (marker.listings[0].exact?.address ?? ""),
        city: marker.kind === "city" ? single : null,
        listings: inCity,
      });
    };
  }, [map, zoom, results]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    let cancelled = false;
    let zoomListener: { remove(): void } | undefined;

    async function start() {
      window.gm_authFailure = () => setFailed(true);
      const [{ Map, OverlayView }, { LatLng, ControlPosition }] = await Promise.all([
        importLibrary<MapsLibrary>("maps"),
        importLibrary<CoreLibrary>("core"),
      ]);
      if (cancelled || !canvasRef.current) return;
      const created = new Map(canvasRef.current, {
        ...START,
        minZoom: 7,
        maxZoom: MAX_ZOOM,
        styles: MAP_STYLES,
        disableDefaultUI: true,
        zoomControl: true,
        // Smaller than Google's 40px buttons, and on the left, clear of the search and list on the right
        controlSize: 28,
        zoomControlOptions: { position: ControlPosition.LEFT_BOTTOM },
        // One finger scrolls the page, two move the map
        gestureHandling: "cooperative",
        clickableIcons: false,
        backgroundColor: "#e8eef2",
      });
      zoomListener = created.addListener("zoom_changed", () => setZoom(Math.round(created.getZoom() ?? START.zoom)));
      created.addListener("click", () => setOpened(null));
      setMap({ map: created, layer: createMarkerLayer(created, OverlayView, LatLng, (m) => onMarkerRef.current(m)) });
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        start().catch(() => !cancelled && setFailed(true));
      },
      { rootMargin: "300px" }
    );
    observer.observe(section);
    return () => {
      cancelled = true;
      observer.disconnect();
      zoomListener?.remove();
    };
  }, []);

  const openedKey = opened?.key ?? null;
  useEffect(() => map?.layer.show(markers, openedKey), [map, markers, openedKey]);

  // Moves the map to what the search found, once the typing pauses
  const searchedRef = useRef(false);
  useEffect(() => {
    if (!map) return;
    const active = query.trim() !== "";
    if (!active && !searchedRef.current) return;
    const timer = setTimeout(() => {
      searchedRef.current = active;
      if (!active) {
        map.map.setCenter(START.center);
        map.map.setZoom(START.zoom);
      } else if (results.length > 0) {
        fitTo(map.map, results);
      }
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [map, query, results]);

  function openResults() {
    if (results.length === 0) return;
    setOpened({ key: null, title: query.trim() ? `${countLabel(results.length)} בחיפוש` : `כל העסקים במפה (${results.length})`, city: null, listings: results });
  }

  if (failed) return null;

  return (
    <section ref={sectionRef} aria-labelledby="business-map-title" className="mx-auto max-w-6xl px-4 pb-6 pt-2 md:pb-8">
      <h2 id="business-map-title" className="mb-3 text-center text-lg font-bold text-slate-800 md:mb-5 md:text-start md:text-2xl md:font-extrabold md:text-slate-900">
        עסקים למכירה על המפה
      </h2>

      <div className="relative h-[480px] overflow-hidden rounded-2xl border border-slate-200 bg-[#e8eef2] shadow-sm md:h-[560px]">
        <div ref={canvasRef} className="absolute inset-0" />
        {!map && (
          <p role="status" className="absolute inset-0 flex items-center justify-center text-sm text-slate-500 motion-safe:animate-pulse">
            המפה נטענת...
          </p>
        )}

        {/* Search on top, and from md up the list right under it, like a side panel. The gap below keeps Google's credit line visible */}
        <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-col gap-2 md:bottom-7 md:end-auto md:w-88">
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              openResults();
            }}
            className="pointer-events-auto flex h-12 shrink-0 items-center rounded-full bg-white ps-4 pe-1.5 shadow-lg ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-brand-500"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-5 w-5 shrink-0 text-brand-600">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            {/* 16px text, so iOS doesn't zoom in on focus */}
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpened(null);
              }}
              aria-label="חיפוש במפה"
              placeholder="עיר, תחום או שם עסק"
              maxLength={100}
              enterKeyHint="search"
              className="min-w-0 flex-1 bg-transparent px-2.5 text-base text-slate-900 placeholder:text-slate-500 focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setOpened(null);
                }}
                aria-label="ניקוי החיפוש"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
              >
                <CloseIcon />
              </button>
            )}
            <button
              type="submit"
              disabled={results.length === 0}
              className="h-9 shrink-0 rounded-full bg-brand-600 px-3.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:bg-slate-300"
            >
              <span aria-live="polite">{results.length === 0 ? "אין תוצאות" : countLabel(results.length)}</span>
            </button>
          </form>

          {opened && <ListPanel opened={opened} onClose={() => setOpened(null)} className="hidden min-h-0 md:flex md:rounded-2xl" />}
        </div>

        {/* Phones: the list sits over the map's lower part */}
        {opened && (
          <ListPanel
            opened={opened}
            onClose={() => setOpened(null)}
            className="absolute inset-x-2 bottom-7 flex max-h-[60%] rounded-2xl md:hidden"
          />
        )}
      </div>
    </section>
  );
}

/** The listings behind a tapped marker, or the search's results. */
function ListPanel({ opened, onClose, className }: { opened: Opened; onClose: () => void; className: string }) {
  const allInCity = opened.city ? cityPath(opened.city) : undefined;
  return (
    <div role="group" aria-label={opened.title} className={`pointer-events-auto flex-col overflow-hidden bg-white shadow-xl ring-1 ring-slate-200 ${className}`}>
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 py-2 pe-2 ps-4">
        <p className="min-w-0 truncate text-sm font-bold text-slate-900">{opened.title}</p>
        <button type="button" onClick={onClose} aria-label="סגירת הרשימה" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100">
          <CloseIcon />
        </button>
      </div>
      <ul className="min-h-0 divide-y divide-slate-100 overflow-y-auto overscroll-contain">
        {opened.listings.map((listing) => (
          <li key={listing.id}>
            <Link href={listing.path} prefetch={false} className="flex gap-3 px-4 py-3 transition-colors hover:bg-brand-50">
              <span className="relative h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                {listing.image && <Image src={listing.image} alt="" fill sizes="80px" className="object-cover" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-sm font-semibold leading-snug text-slate-900">{listing.title}</span>
                <span className="block truncate text-xs text-slate-500">
                  {listing.category} · {listing.exact ? `${listing.exact.address}, ${listing.city}` : listing.city}
                </span>
                <span className="mt-0.5 block text-sm font-bold text-brand-700">{listing.price}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {allInCity && (
        <Link href={allInCity} prefetch={false} className="shrink-0 border-t border-slate-100 px-4 py-3 text-center text-sm font-semibold text-brand-700 hover:underline">
          לכל העסקים ב{opened.city} ←
        </Link>
      )}
    </div>
  );
}

function CloseIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="h-4 w-4">
      <path d="M5 5l10 10M15 5L5 15" />
    </svg>
  );
}

function fitTo(map: GoogleMap, listings: MapListing[]) {
  const points = listings.map((l) => l.exact ?? l.center);
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const [north, south, east, west] = [Math.max(...lats), Math.min(...lats), Math.max(...lngs), Math.min(...lngs)];
  // One spot (a single city): fitBounds would zoom all the way in
  if (north - south < 0.01 && east - west < 0.01) {
    map.setCenter({ lat: north, lng: east });
    map.setZoom(EXACT_ZOOM);
  } else map.fitBounds({ north, south, east, west }, 70);
}

/** Our markers as real buttons over the map (an OverlayView), so they get the site's font, RTL and keyboard focus. */
function createMarkerLayer(
  map: GoogleMap,
  OverlayView: MapsLibrary["OverlayView"],
  LatLng: CoreLibrary["LatLng"],
  onClick: (marker: MapMarker) => void
): MarkerLayer {
  const root = document.createElement("div");
  let placed: { el: HTMLElement; position: object }[] = [];

  class Layer extends OverlayView implements GoogleOverlay {
    onAdd() {
      this.getPanes()?.overlayMouseTarget.appendChild(root);
    }
    draw() {
      const projection = this.getProjection();
      if (!projection) return;
      for (const { el, position } of placed) {
        const point = projection.fromLatLngToDivPixel(position);
        if (!point) continue;
        el.style.left = `${point.x}px`;
        el.style.top = `${point.y}px`;
      }
    }
    onRemove() {
      root.remove();
    }
  }
  const layer = new Layer();
  layer.setMap(map);

  return {
    show(markers, selectedKey) {
      placed = markers.map((marker) => {
        const el = markerButton(marker, marker.key === selectedKey);
        el.addEventListener("click", () => onClick(marker));
        // Keeps the tap from also reaching the map, which would close the list
        OverlayView.preventMapHitsFrom(el);
        return { el, position: new LatLng({ lat: marker.lat, lng: marker.lng }) };
      });
      root.replaceChildren(...placed.map((p) => p.el));
      layer.draw();
    },
  };
}

const MARKER_BASE =
  "absolute flex cursor-pointer items-center whitespace-nowrap font-sans transition-transform hover:z-20 hover:scale-105 focus-visible:z-20 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-navy-900";

function markerButton(marker: MapMarker, selected: boolean): HTMLButtonElement {
  const count = marker.listings.length;
  const el = document.createElement("button");
  el.type = "button";
  el.dir = "rtl";
  const span = (className: string, text: string) => {
    const node = document.createElement("span");
    node.className = className;
    node.textContent = text;
    return node;
  };

  if (marker.kind === "pin") {
    const single = count === 1;
    el.className = `${MARKER_BASE} z-10 -translate-x-1/2 -translate-y-[calc(100%+6px)] rounded-full border-2 border-white px-3 py-1 text-xs font-bold text-white shadow-md ${selected ? "bg-navy-900" : "bg-brand-600"}`;
    el.append(
      span("", single ? marker.listings[0].priceShort : countLabel(count)),
      // The little tail that points at the address
      span(`absolute -bottom-[7px] left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-white ${selected ? "bg-navy-900" : "bg-brand-600"}`, "")
    );
    el.setAttribute("aria-label", single ? `${marker.listings[0].title}, ${marker.listings[0].price}` : `${countLabel(count)} בכתובות סמוכות`);
    return el;
  }

  const [city, ...others] = marker.cities;
  const label = others.length ? `${city} והסביבה` : city;
  const size = count >= 20 ? "h-13 w-13 text-lg" : count >= 5 ? "h-11 w-11 text-base" : "h-9 w-9 text-sm";
  el.className = `${MARKER_BASE} -translate-x-1/2 -translate-y-1/2 flex-col`;
  el.append(
    span(`flex items-center justify-center rounded-full border-2 border-white font-extrabold text-white shadow-lg ring-4 ${size} ${selected ? "bg-navy-900 ring-navy-900/25" : "bg-brand-600 ring-brand-500/30"}`, String(count)),
    span("absolute top-full mt-1.5 rounded-full bg-white/95 px-2 py-0.5 text-[11px] font-bold leading-tight text-navy-900 shadow-sm", label)
  );
  el.setAttribute("aria-label", `${countLabel(count)}: ${label}`);
  return el;
}
