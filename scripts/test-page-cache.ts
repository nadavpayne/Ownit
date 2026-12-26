// Self-checks for the Cache-Control the Worker sends with pages.
//   npm run test:page-cache

import assert from "node:assert/strict";
import { withFreshPage } from "@/lib/pageCache";

const SWR = "s-maxage=300, stale-while-revalidate=2592000";
const FRESH = "public, max-age=0, must-revalidate";
const cacheOf = (type: string, cache: string) =>
  withFreshPage(new Response("x", { headers: { "content-type": type, "cache-control": cache } })).headers.get("cache-control");

assert.equal(cacheOf("text/html; charset=utf-8", SWR), FRESH, "page");
assert.equal(cacheOf("text/x-component", SWR), FRESH, "navigation data");
assert.equal(cacheOf("text/html", "private, no-store"), "private, no-store", "a private page stays private");
assert.equal(cacheOf("image/jpeg", SWR), SWR, "images keep their own caching");

const page = withFreshPage(new Response("x", { status: 404, headers: [["content-type", "text/html"], ["cache-control", SWR], ["set-cookie", "a=1"], ["set-cookie", "b=2"]] }));
assert.equal(page.status, 404, "status kept");
assert.deepEqual(page.headers.getSetCookie(), ["a=1", "b=2"], "cookies kept");
console.log("page cache: ok");
