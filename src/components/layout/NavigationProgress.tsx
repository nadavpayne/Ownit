"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { NAVIGATION_START_EVENT } from "@/lib/navigationProgress";

// Prefetched pages swap in faster than this, so they never flash the bar
const SHOW_AFTER_MS = 150;
// A navigation that redirects back to this same URL never changes it
const GIVE_UP_AFTER_MS = 15_000;

/**
 * Orange bar at the top of the page while the next page loads. Used instead of
 * loading.tsx files, which send a 200 before the page runs and so would turn
 * listing 404s and 308 redirects into soft ones.
 */
export function NavigationProgress() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let show: ReturnType<typeof setTimeout>;
    let giveUp: ReturnType<typeof setTimeout>;
    const clearTimers = () => {
      clearTimeout(show);
      clearTimeout(giveUp);
    };
    const onStart = () => {
      clearTimers();
      show = setTimeout(() => setVisible(true), SHOW_AFTER_MS);
      giveUp = setTimeout(() => setVisible(false), GIVE_UP_AFTER_MS);
    };

    window.addEventListener(NAVIGATION_START_EVENT, onStart);
    return () => {
      window.removeEventListener(NAVIGATION_START_EVENT, onStart);
      clearTimers();
      setVisible(false);
    };
  }, [pathname, search]);

  if (!visible) return null;
  return (
    <div role="progressbar" aria-label="הדף נטען" className="fixed inset-x-0 top-0 z-50 h-1 overflow-hidden bg-brand-100">
      <div className="h-full w-1/4 animate-[nav-progress_1.1s_ease-in-out_infinite] rounded-full bg-brand-600" />
    </div>
  );
}
