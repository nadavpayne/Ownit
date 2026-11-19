// Self-checks for lib/soldStory: days to sale, the label, the message time and the message cleanup.
// Run: npm run test:sold-story
import assert from "node:assert/strict";
import { cleanSoldMessage, daysToSell, messageTime, SOLD_MESSAGE_MAX, soldInLabel } from "../src/lib/soldStory";

const d = (s: string) => new Date(s);

assert.equal(daysToSell(d("2026-11-01T10:00:00Z"), null), null, "no sale date");
assert.equal(daysToSell(d("2026-11-10T10:00:00Z"), d("2026-11-01T10:00:00Z")), null, "sale before listing");
assert.equal(daysToSell(d("2026-11-01T10:00:00Z"), d("2026-11-01T15:00:00Z")), 1, "same day counts as 1");
assert.equal(daysToSell(d("2026-11-01T10:00:00Z"), d("2026-11-24T09:00:00Z")), 23, "rounds to whole days");

assert.equal(soldInLabel(1), "נמכר תוך יום אחד");
assert.equal(soldInLabel(23), "נמכר תוך 23 ימים");

assert.equal(messageTime(d("2026-11-19T12:32:00Z")), "14:32", "Israel time (UTC+2 in November)");

assert.deepEqual(cleanSoldMessage("   "), { ok: true, text: null }, "empty clears");
assert.deepEqual(cleanSoldMessage(" תודה!\r\nסגרנו "), { ok: true, text: "תודה!\nסגרנו" }, "trims, keeps line breaks");
assert.equal(cleanSoldMessage("א".repeat(SOLD_MESSAGE_MAX + 1)).ok, false, "too long");

console.log("sold-story: all checks passed");
