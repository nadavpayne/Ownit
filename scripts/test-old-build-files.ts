// Self-checks for the Worker's answers to files of an older build.
//   npm run test:old-build-files

import assert from "node:assert/strict";
import { answerForOldBuildFile, RELOAD_SCRIPT } from "@/lib/oldBuildFiles";

const home = async () => '<link rel="stylesheet" href="/_next/static/css/new123.css" data-precedence="next"/>';

async function main() {
  const css = await answerForOldBuildFile("/_next/static/css/old456.css", home);
  assert.equal(css?.status, 302);
  assert.equal(css?.headers.get("location"), "/_next/static/css/new123.css");
  assert.equal(css?.headers.get("cache-control"), "no-store");
  assert.equal(await answerForOldBuildFile("/_next/static/css/new123.css", home), null, "never redirects to itself");
  assert.equal(await answerForOldBuildFile("/_next/static/css/old456.css", async () => ""), null, "no stylesheet found");
  assert.equal(await (await answerForOldBuildFile("/_next/static/chunks/app/page-1.js", home))?.text(), RELOAD_SCRIPT);
  assert.equal(await answerForOldBuildFile("/_next/static/media/font.woff2", home), null);
  assert.equal(await answerForOldBuildFile("/businesses", home), null);
  new Function(RELOAD_SCRIPT);
  console.log("old build files: ok");
}
main();
