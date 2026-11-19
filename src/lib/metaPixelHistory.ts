// Keeps the typed search text (?q=…) out of the PageViews Meta's script sends by itself on page
// changes. It hooks history.pushState / replaceState and listens for popstate, and reads location.href
// right then; these guards make it see the address without ?q=, while the site's router keeps the real one.
// lib/metaPixel covers the events the site sends itself.

import { withoutSearchText } from "@/lib/metaPixel";

/** The address without its search text, or null when it has none. */
function stripped(url: string | URL): string | null {
  const u = new URL(url, location.href);
  if (!u.searchParams.has("q")) return null;
  u.searchParams.delete("q");
  return u.href;
}

let popstateGuarded = false;

/**
 * Runs Meta's popstate listener (only Meta's: told apart by fbevents in the call stack) with the
 * search text hidden. Next's own listener, added earlier, still reads the real address first.
 * Must run before Meta's script loads.
 */
export function guardMetaPopstate() {
  if (popstateGuarded) return;
  popstateGuarded = true;
  const add = window.addEventListener;
  window.addEventListener = function (this: Window, type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions) {
    if (type === "popstate" && typeof listener === "function" && new Error().stack?.includes("connect.facebook.net")) {
      const meta = listener;
      return add.call(this, type, function (this: Window, e: Event) {
        withoutSearchText(() => meta.call(this, e));
      }, options);
    }
    return add.call(this, type, listener, options);
  } as typeof window.addEventListener;
}

let historyGuarded = false;

type HistoryMethod = History["pushState"];

/**
 * Wraps one history method so the router's push / replace reaches it with the search text removed,
 * then puts the real address back with the browser's own replaceState, which neither Meta nor the
 * router hears. Only the router's calls (state carries __NA) are touched; anything else passes through.
 */
function guarded(inner: HistoryMethod): HistoryMethod {
  return function (this: History, state: unknown, unused: string, url?: string | URL | null) {
    const clean = url != null && (state as { __NA?: unknown } | null)?.__NA ? stripped(url) : null;
    if (!clean) return inner.call(this, state, unused, url);
    const real = new URL(url!, location.href).href;
    inner.call(this, state, unused, clean);
    History.prototype.replaceState.call(this, history.state, "", real);
  };
}

/**
 * Meta's script installs its history hook some time after it loads, by assigning its own wrapper to
 * history.pushState / replaceState. From here on, whatever is assigned there is wrapped by `guarded`,
 * so the guard always sits outside Meta's hook. Must run before Meta's script loads.
 */
export function guardMetaHistory() {
  if (historyGuarded) return;
  historyGuarded = true;
  for (const method of ["pushState", "replaceState"] as const) {
    let current = history[method];
    Object.defineProperty(history, method, {
      configurable: true,
      get: () => current,
      set: (fn: HistoryMethod) => {
        current = guarded(fn);
      },
    });
  }
}
