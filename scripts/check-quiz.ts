// Self-check for the business-match quiz: npx tsx scripts/check-quiz.ts
import assert from "node:assert/strict";
import { PERSONALITY_QUESTIONS } from "../src/lib/quiz/questions";
import { PERSONAS } from "../src/lib/quiz/personas";
import { parseQuizAnswers, pickMatches, pickPersona, quizAnswersToQuery, scoreCategories } from "../src/lib/quiz/scoring";

const nightOwl = {
  work: "operations",
  hours: "full",
  when: "nights",
  background: "food",
  customers: "nightlife",
  risk: "high",
  budget: "FROM_250K_TO_500K",
  region: "CENTER",
  timeframe: "IMMEDIATE",
};

// Round trip through the URL, and anything missing or unknown is rejected
const answers = parseQuizAnswers((k) => nightOwl[k as keyof typeof nightOwl]);
assert.ok(answers);
const params = new URLSearchParams(quizAnswersToQuery(answers));
assert.deepEqual(parseQuizAnswers((k) => params.get(k)), answers);
assert.equal(parseQuizAnswers((k) => (k === "risk" ? null : nightOwl[k as keyof typeof nightOwl])), null);
assert.equal(parseQuizAnswers((k) => (k === "budget" ? "LOTS" : nightOwl[k as keyof typeof nightOwl])), null);
assert.equal(parseQuizAnswers((k) => (k === "when" ? "hacker" : nightOwl[k as keyof typeof nightOwl])), null);

// Scoring: first slug of an answer 2 points, the rest 1, times the question's weight
const scores = scoreCategories(answers.picks);
assert.equal(scores.get("restaurant"), 10); // operations 1 + full 2 + nights 1 + food 2×3
assert.equal(scores.get("bar"), 7); // full 1 + nights 2 + nightlife 2×2
assert.equal(scores.get("pizzeria"), 7); // full 1 + nights 1 + food 1×3 + nightlife 1×2
// "No experience" counts once, not three times
assert.equal(scoreCategories({ ...answers.picks, background: "none" }).get("chain-branch"), 2);

// The two top scorers (a tie goes to the heavier question: pizzeria came from "food"),
// then the strongest category from another group as the surprise
const groupOf: Record<string, string> = {
  restaurant: "restaurants", pizzeria: "restaurants", cafe: "restaurants", catering: "restaurants", bakery: "restaurants",
  shawarma: "restaurants", bar: "clubs-bars", club: "clubs-bars", kiosk: "kiosk", "cleaning-company": "cleaning",
  "shipping-delivery-company": "delivery", "manufacturing-plant": "factories", "saas-platform": "digital",
  "mobile-app": "digital", "online-store": "digital",
};
const matches = pickMatches(scores, groupOf);
assert.deepEqual(matches.map((m) => [m.kind, m.slug]), [["best", "restaurant"], ["also", "pizzeria"], ["surprise", "bar"]]);
// The persona follows the top match when one holds it, else the most points (restaurant is in none)
assert.equal(pickPersona(scores, matches[0].slug).id, "night-animal");
assert.equal(pickPersona(scores, "kiosk").id, "neighborhood-king");
// No other group strong enough: the third top scorer instead of a weak surprise
const narrow = new Map([["restaurant", 10], ["pizzeria", 8], ["cafe", 6], ["kiosk", 2]]);
assert.deepEqual(pickMatches(narrow, groupOf).map((m) => [m.kind, m.slug]), [["best", "restaurant"], ["also", "pizzeria"], ["also", "cafe"]]);
// Categories that aren't in the DB are skipped
assert.ok(pickMatches(scores, { club: "clubs-bars" }).every((m) => m.slug === "club"));

// Every answer of every question maps to a persona-reachable set, and no persona is unreachable
const personaHits = new Set<string>();
for (const q of PERSONALITY_QUESTIONS) for (const a of q.answers) assert.ok(a.categories.length >= 3, `${q.id}.${a.id}`);
for (const p of PERSONAS) {
  const reachable = PERSONALITY_QUESTIONS.some((q) => q.answers.some((a) => a.categories.some((c) => p.categories.includes(c))));
  if (reachable) personaHits.add(p.id);
}
assert.equal(personaHits.size, PERSONAS.length);

console.log("quiz checks passed");
