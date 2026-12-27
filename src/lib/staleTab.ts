// Browser only. Every deploy replaces the site's script files, so a tab opened before one can fail to
// load the next page ("משהו השתבש" with no error code, 26.12.2026). A reload brings the new version.

export const RELOADED_KEY = "staleTabReloadedAt";
export const RETRY_AFTER_MS = 60_000;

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

/**
 * Inline <head> script: a page the browser kept from before a deploy can point at a stylesheet that is gone,
 * and then shows with no design. Reloads once, under the same once-a-minute limit. Next.js puts the
 * stylesheets above this script, so besides listening it looks for one that already failed: its sheet is
 * empty in Safari and null in Chrome (where null can also mean "still loading" until the load event).
 */
export const MISSING_STYLES_SCRIPT = `(function(){var done=false;function isCss(l){return l&&l.tagName==="LINK"&&l.rel==="stylesheet"&&(l.getAttribute("href")||"").indexOf("/_next/static/")===0}function reload(){if(done||navigator.onLine===false)return;try{var k=${JSON.stringify(RELOADED_KEY)};if(Date.now()-Number(sessionStorage.getItem(k)||0)<${RETRY_AFTER_MS})return;sessionStorage.setItem(k,String(Date.now()))}catch(e){return}done=true;location.reload()}addEventListener("error",function(e){if(isCss(e.target))reload()},true);function missing(l,loaded){try{return l.sheet?l.sheet.cssRules.length===0:loaded}catch(e){return false}}function check(e){var l=document.querySelectorAll("link"),i;for(i=0;i<l.length;i++)if(isCss(l[i])&&missing(l[i],e.type==="load"))return reload()}document.addEventListener("DOMContentLoaded",check);addEventListener("load",check)})()`;
