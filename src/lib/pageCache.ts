// Pages must be checked with the server on every visit. Next.js marks the cached ones "s-maxage=300,
// stale-while-revalidate=<a month>" for a CDN, but Safari follows it too: it opened the site from its own
// weeks-old copy, whose stylesheet a later deploy had removed, so the page showed with no design until a
// refresh (26.12.2026). OpenNext's R2 cache doesn't read this header, so pages stay as fast on the server.

const PAGE_CACHE_CONTROL = "public, max-age=0, must-revalidate";

/** The response with a browser-safe Cache-Control, when it is a page (or its navigation data) marked as above. */
export function withFreshPage(response: Response): Response {
  if (!/^text\/(html|x-component)/.test(response.headers.get("content-type") ?? "")) return response;
  if (!/s-maxage|stale-while-revalidate/.test(response.headers.get("cache-control") ?? "")) return response;
  const fresh = new Response(response.body, response);
  fresh.headers.set("cache-control", PAGE_CACHE_CONTROL);
  return fresh;
}
