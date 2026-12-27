// Each deploy replaces the build files (/_next/static). Phones still hold page copies saved before PR #30,
// with nothing in them that can recover, and Safari opens them with their stylesheet gone: a page with no
// design (27.12.2026). So the Worker answers for files of an older build:
// - a stylesheet: a redirect to the current one, so the old copy looks right.
// - a script: a small one that reloads the page, only while the page is still opening and at most once a
//   minute. In a page already in use it does nothing, and lib/staleTab handles the failure as before.

import { RELOADED_KEY, RETRY_AFTER_MS } from "@/lib/staleTab";

const CSS_FILE = /\/_next\/static\/css\/[\w.-]+\.css/;

export const RELOAD_SCRIPT = `(function(){if(document.readyState==="complete")return;try{var k=${JSON.stringify(RELOADED_KEY)};if(Date.now()-Number(sessionStorage.getItem(k)||0)<${RETRY_AFTER_MS})return;sessionStorage.setItem(k,String(Date.now()))}catch(e){return}location.reload()})()`;

/** What to answer for a missing build file, or null to keep the 404. `homeHtml` loads the current home page. */
export async function answerForOldBuildFile(pathname: string, homeHtml: () => Promise<string>): Promise<Response | null> {
  if (/^\/_next\/static\/css\/[^/]+\.css$/.test(pathname)) {
    const current = (await homeHtml()).match(CSS_FILE)?.[0];
    if (!current || current === pathname) return null;
    return new Response(null, { status: 302, headers: { location: current, "cache-control": "no-store" } });
  }
  if (/^\/_next\/static\/chunks\/.+\.js$/.test(pathname)) {
    return new Response(RELOAD_SCRIPT, { headers: { "content-type": "text/javascript; charset=utf-8", "cache-control": "no-store" } });
  }
  return null;
}
