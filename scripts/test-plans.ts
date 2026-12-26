// Self-checks for the packages: prices per month, bumps, email days and the 5-inquiries promise.
//   npm run test:plans

import assert from "node:assert/strict";
import { PRICING_PLANS, planPriceText } from "@/lib/pricing";
import { activeTier, lastBump, shownTier, sortByTier } from "@/lib/listingTiers";
import { completedAt, isBuyerAlertDay, isReportDay } from "@/lib/planSchedule";

const now = new Date("2027-01-20T10:00:00Z");
const ago = (days: number, hours = 0) => new Date(now.getTime() - (days * 24 + hours) * 3_600_000);
const listing = (id: string, tier: "basic" | "featured" | "fast", start: Date, billingStatus = "paid", listingNumber = 1) => ({
  id, listingNumber, tier, billingStatus, planStartsAt: start, planEndsAt: new Date(start.getTime() + 120 * 86_400_000),
});
const order = (rows: ReturnType<typeof listing>[], at = now, homeIds: string[] = []) => sortByTier(rows, homeIds, at).map((r) => r.id).join();

// paid only, most expensive first
assert.deepEqual(PRICING_PLANS.map((p) => p.price), [999, 349, 149]);
assert.match(planPriceText(PRICING_PLANS[2]), /37\.25.*לחודש.*149/);

// tiers count only while paid and running
assert.equal(activeTier(listing("a", "fast", ago(121)), now), "basic");
assert.equal(activeTier(listing("a", "fast", ago(1), "pending"), now), "basic");
assert.equal(order([listing("b", "basic", ago(0)), listing("m", "featured", ago(3)), listing("f", "fast", ago(50))]), "f,m,b");

// featured: a listing 7 days and an hour in was just bumped over one that started 3 days ago
assert.equal(order([listing("new", "featured", ago(3)), listing("bumped", "featured", ago(7, 1))]), "bumped,new");
// fast: listings take turns during the day
const pair = [listing("x", "fast", ago(10, 2)), listing("y", "fast", ago(20, 5))];
assert.equal(order(pair), "x,y");
assert.equal(order(pair, new Date(now.getTime() + 20 * 3_600_000)), "y,x");
assert.equal(lastBump(listing("b", "basic", ago(5)), now), 0);

// showcase: home page listings show as fast and the fixed list as featured, always after paying ones
const free = (id: string, listingNumber = 1) => listing(id, "basic", ago(5), "legacy_free", listingNumber);
assert.equal(shownTier(free("h"), ["h"], now), "fast");
assert.equal(shownTier(free("s", 1054), [], now), "featured");
assert.equal(shownTier(free("s"), [], now), "basic");
assert.equal(
  order([free("plain"), free("s", 1054), free("h2"), free("h1"), listing("m", "featured", ago(3)), listing("f", "fast", ago(9))], now, ["f", "h1", "h2"]),
  "f,h1,h2,m,s,plain"
);

// email days
assert.equal(isBuyerAlertDay("featured", ago(30), now), true);
assert.equal(isBuyerAlertDay("featured", ago(60), now), false);
assert.equal(isBuyerAlertDay("fast", ago(60), now), true);
assert.equal(isBuyerAlertDay("basic", ago(30), now), false);
assert.equal(isReportDay(ago(0), now), false);
assert.equal(isReportDay(ago(90), now), true);

// the promise: 4 inquiries keep it up; the 5th ends it, never before the period does
const end = ago(10);
assert.equal(completedAt(end, [ago(50), ago(40), ago(30), ago(20)]), null);
assert.deepEqual(completedAt(end, [ago(50), ago(40), ago(30), ago(20), ago(2)]), ago(2));
assert.deepEqual(completedAt(end, [ago(50), ago(40), ago(30), ago(20), ago(15)]), end);

console.log("package self-checks passed");
