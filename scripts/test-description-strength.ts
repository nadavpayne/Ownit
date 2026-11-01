// Self-checks for the listing description meter.
//   npx tsx scripts/test-description-strength.ts

import assert from "node:assert/strict";
import { FULL_AT, descriptionStrength } from "@/lib/descriptionStrength";

const at = (length: number) => descriptionStrength("א".repeat(length));

assert.deepEqual(at(0), { message: "מרגיש לנו שהטקסט קצר מדי", color: "bg-red-400", percent: 0 });
assert.equal(at(49).color, "bg-red-400");
assert.equal(at(50).color, "bg-orange-400");
assert.equal(at(120).color, "bg-amber-400");
assert.equal(at(200).color, "bg-lime-400");
assert.equal(at(FULL_AT).color, "bg-emerald-400");
assert.equal(at(FULL_AT).percent, 100);
assert.equal(at(5000).percent, 100); // no limit: long text stays full
assert.equal(descriptionStrength("   ").percent, 0); // spaces don't count

console.log("descriptionStrength self-checks passed");
