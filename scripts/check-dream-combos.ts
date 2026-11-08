// Self-check for the dream-business multi-select: npx tsx scripts/check-dream-combos.ts
import assert from "node:assert/strict";
import { mergePriceRanges, toDreamSearches } from "../src/lib/dreamSearchCombos";

// Price ranges merge into one span; an open-ended range removes the top; unknown values are ignored
assert.equal(mergePriceRanges([]), "");
assert.equal(mergePriceRanges(["100000-300000"]), "100000-300000");
assert.equal(mergePriceRanges(["300000-500000", "100000-300000"]), "100000-500000");
assert.equal(mergePriceRanges(["0-100000", "2500000-"]), "0-");
assert.equal(mergePriceRanges(["junk"]), "");
assert.equal(mergePriceRanges(["-250000"]), "-250000"); // the quiz draft's budget keeps no floor
assert.equal(mergePriceRanges(["-250000", "300000-500000"]), "-500000");

// One search per field × deal type; nothing picked means "all"
assert.deepEqual(toDreamSearches({ cityId: "", groupIds: [], types: [], priceRanges: [] }), [{ cityId: "", groupId: "", type: "", priceRange: "" }]);
const many = toDreamSearches({ cityId: "c1", groupIds: ["g1", "g2"], types: ["SALE", "RENT"], priceRanges: ["100000-300000"] });
assert.equal(many.length, 4);
assert.ok(many.every((s) => s.cityId === "c1" && s.priceRange === "100000-300000"));
assert.deepEqual(many.map((s) => `${s.groupId}/${s.type}`), ["g1/SALE", "g1/RENT", "g2/SALE", "g2/RENT"]);

console.log("dream combos checks passed");
