// Run: npx tsx scripts/test-navigation-progress.ts
import assert from "node:assert/strict";
import { changesPage } from "../src/lib/navigationProgress";

const here = "https://ownit-il.com/businesses?page=2#top";

assert.equal(changesPage("/guides", here), true, "another page");
assert.equal(changesPage("/businesses?page=3", here), true, "other search results");
assert.equal(changesPage("https://ownit-il.com/guides", here), true, "absolute URL");
assert.equal(changesPage("/businesses?page=2", here), false, "same page");
assert.equal(changesPage("/businesses?page=2#results", here), false, "anchor on the same page");

console.log("navigation progress checks passed");
