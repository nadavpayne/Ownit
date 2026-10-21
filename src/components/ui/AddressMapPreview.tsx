"use client";

import { useEffect, useRef } from "react";
import { importLibrary, type MapsLibrary, type MarkerLibrary } from "@/lib/googleMaps";

type Position = { lat: number; lng: number };

/** Small Google map with a pin on the chosen address, so the seller can see it's the right place. */
export function AddressMapPreview({ position }: { position: Position }) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<{ map: InstanceType<MapsLibrary["Map"]>; marker: InstanceType<MarkerLibrary["Marker"]> } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (mapRef.current) {
        mapRef.current.map.setCenter(position);
        mapRef.current.marker.setPosition(position);
        return;
      }
      const [{ Map }, { Marker }] = await Promise.all([
        importLibrary<MapsLibrary>("maps"),
        importLibrary<MarkerLibrary>("marker"),
      ]);
      if (cancelled || !ref.current) return;
      const map = new Map(ref.current, {
        center: position,
        zoom: 17,
        disableDefaultUI: true,
        zoomControl: true,
        gestureHandling: "cooperative",
        clickableIcons: false,
      });
      mapRef.current = { map, marker: new Marker({ map, position }) };
    })().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [position]);

  return (
    <div
      ref={ref}
      role="img"
      aria-label="מפה עם מיקום הכתובת שנבחרה"
      className="mt-3 h-48 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
    />
  );
}
