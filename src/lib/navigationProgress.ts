// Shared by instrumentation-client.ts (navigation starts) and NavigationProgress (the bar).

export const NAVIGATION_START_EVENT = "ownit:navigation-start";

/** Whether going to `url` loads something new: not the same page, and not just a #anchor on it. */
export function changesPage(url: string, currentUrl: string): boolean {
  const target = new URL(url, currentUrl);
  const current = new URL(currentUrl);
  return target.pathname !== current.pathname || target.search !== current.search;
}
