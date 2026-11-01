import { changesPage, NAVIGATION_START_EVENT } from "@/lib/navigationProgress";

/** Next.js calls this when a navigation starts; NavigationProgress listens for the event. */
export function onRouterTransitionStart(url: string) {
  if (changesPage(url, window.location.href)) window.dispatchEvent(new Event(NAVIGATION_START_EVENT));
}
