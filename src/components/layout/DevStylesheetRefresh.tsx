"use client";

import { useEffect } from "react";

/**
 * Dev only. A phone tab that sleeps through live updates can wake up with the
 * new markup but the old stylesheet, so classes added since then do nothing.
 * Re-fetches the stylesheets on load and whenever the tab becomes visible,
 * the same way Next's own live reload swaps them (new copy first, then drop the old).
 */
export function DevStylesheetRefresh() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;

    const refresh = () => {
      // Grouped by file so a refresh that overlaps an earlier one (or Next's own
      // ?ts= swap) still ends with a single copy of each stylesheet
      const byFile = new Map<string, HTMLLinkElement[]>();
      document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"][href*="/_next/"]').forEach((link) => {
        const file = link.href.split("?")[0];
        byFile.set(file, [...(byFile.get(file) ?? []), link]);
      });
      byFile.forEach((links, file) => {
        const last = links[links.length - 1];
        const fresh = last.cloneNode() as HTMLLinkElement;
        fresh.href = `${file}?v=${Date.now()}`;
        fresh.onload = () => links.forEach((link) => link.remove());
        last.after(fresh);
      });
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) refresh();
    };

    refresh();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);

  return null;
}
