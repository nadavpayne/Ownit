// Browser only. Every deploy replaces the site's script files, so a tab opened before one can fail to
// load the next page ("משהו השתבש" with no error code, 26.12.2026). A reload brings the new version.

const RELOADED_KEY = "staleTabReloadedAt";
const RETRY_AFTER_MS = 60_000;

export const isStaleTabError = (error: Error) =>
  error.name === "ChunkLoadError" || /Loading (CSS )?chunk .+ failed|Failed to load chunk|dynamically imported module/i.test(error.message);

/** Reloads the page for a stale-tab error, at most once a minute so a lasting failure can't loop. True when reloading. */
export function reloadIfStaleTab(error: Error): boolean {
  if (!isStaleTabError(error)) return false;
  try {
    const last = Number(sessionStorage.getItem(RELOADED_KEY) ?? 0);
    if (Date.now() - last < RETRY_AFTER_MS) return false;
    sessionStorage.setItem(RELOADED_KEY, String(Date.now()));
  } catch {
    return false; // No storage to remember the reload: leave it to the button
  }
  window.location.reload();
  return true;
}
