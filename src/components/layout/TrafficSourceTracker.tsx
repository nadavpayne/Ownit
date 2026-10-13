"use client";

import { useEffect } from "react";
import { captureTrafficSource } from "@/lib/trafficSource";

/** Records where the visitor came from (referrer, UTM tags) on the page they land on. */
export function TrafficSourceTracker() {
  useEffect(() => {
    captureTrafficSource();
  }, []);
  return null;
}
