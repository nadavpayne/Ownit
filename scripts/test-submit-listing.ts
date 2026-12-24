// Self-checks: sending a listing always ends in an answer the wizard can show, and photo sizes are scaled right.
//   npm run test:submit-listing

import assert from "node:assert/strict";
import { fitPhoto, MAX_PHOTO_SIDE } from "@/lib/shrinkPhoto";
import { submitListing } from "@/lib/submitListing";

async function main() {
  console.error = () => {};
  const answerWith = (answer: () => Promise<Response>) => {
    globalThis.fetch = answer as typeof fetch;
    return submitListing(new FormData());
  };

  const saved = { success: true, businessId: "b1", checkoutUrl: null };
  assert.deepEqual(await answerWith(async () => Response.json(saved)), saved, "a saved listing is passed on");
  const refused = { success: false, error: "יש לבחור מסלול פרסום" };
  assert.deepEqual(await answerWith(async () => Response.json(refused)), refused, "the server's own message is passed on");

  for (const [name, answer] of Object.entries({
    "connection lost": async () => { throw new TypeError("Failed to fetch"); },
    "Cloudflare error page": async () => new Response("<html>1102</html>", { status: 503 }),
    "409 after a deploy": async () => new Response("Server Action unavailable.", { status: 409 }),
    "too large": async () => new Response("", { status: 413 }),
    "empty JSON": async () => Response.json(null),
  })) {
    const result = await answerWith(answer);
    assert.ok(!result.success && result.error, `${name}: an error message, not a throw`);
  }

  assert.deepEqual(fitPhoto(4000, 3000), { width: MAX_PHOTO_SIDE, height: 1500 });
  assert.deepEqual(fitPhoto(3000, 4000), { width: 1500, height: MAX_PHOTO_SIDE });
  assert.deepEqual(fitPhoto(800, 600), { width: 800, height: 600 }, "never scaled up");
  assert.deepEqual(fitPhoto(20000, 3), { width: MAX_PHOTO_SIDE, height: 1 }, "never zero");
  console.log("submit-listing: ok");
}

void main();
