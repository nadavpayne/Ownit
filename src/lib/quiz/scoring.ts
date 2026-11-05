// Quiz scoring: pure functions, no DB. The result page and the lead action both
// score from the raw answers, so a result is never taken from the browser.

import type { BudgetValue, TimeframeValue } from "@/lib/leads";
import type { RegionValue } from "@/lib/regions";
import {
  BUDGET_QUESTION,
  PERSONALITY_QUESTIONS,
  PRIMARY_POINTS,
  REGION_QUESTION,
  SECONDARY_POINTS,
  TIMEFRAME_QUESTION,
} from "@/lib/quiz/questions";
import { PERSONAS, type Persona } from "@/lib/quiz/personas";

export type QuizAnswers = {
  /** question id → answer id, one per personality question */
  picks: Record<string, string>;
  budget: BudgetValue;
  region: RegionValue | "ANY";
  timeframe: TimeframeValue;
};

export type MatchKind = "best" | "also" | "surprise";
export type QuizMatch = { slug: string; kind: MatchKind };

/** Reads the answers from URL params or form data; null when anything is missing or unknown. */
export function parseQuizAnswers(get: (key: string) => string | null | undefined): QuizAnswers | null {
  const picks: Record<string, string> = {};
  for (const q of PERSONALITY_QUESTIONS) {
    const answer = get(q.id);
    if (!answer || !q.answers.some((a) => a.id === answer)) return null;
    picks[q.id] = answer;
  }
  const budget = get(BUDGET_QUESTION.id);
  const region = get(REGION_QUESTION.id);
  const timeframe = get(TIMEFRAME_QUESTION.id);
  if (!BUDGET_QUESTION.options.some((o) => o.value === budget)) return null;
  if (!REGION_QUESTION.options.some((o) => o.value === region)) return null;
  if (!TIMEFRAME_QUESTION.options.some((o) => o.value === timeframe)) return null;
  return { picks, budget: budget as BudgetValue, region: region as QuizAnswers["region"], timeframe: timeframe as TimeframeValue };
}

/** The answers as a query string for /quiz/result. */
export function quizAnswersToQuery(answers: QuizAnswers): string {
  return new URLSearchParams({
    ...answers.picks,
    [BUDGET_QUESTION.id]: answers.budget,
    [REGION_QUESTION.id]: answers.region,
    [TIMEFRAME_QUESTION.id]: answers.timeframe,
  }).toString();
}

/**
 * Points per category slug (times the question weight). Heavier questions are counted first,
 * and ties keep the order slugs first scored in, so a tie goes to what the buyer's experience
 * and customers point to.
 */
export function scoreCategories(picks: QuizAnswers["picks"]): Map<string, number> {
  const scores = new Map<string, number>();
  const byWeight = [...PERSONALITY_QUESTIONS].sort((a, b) => (b.weight ?? 1) - (a.weight ?? 1));
  for (const q of byWeight) {
    const answer = q.answers.find((a) => a.id === picks[q.id]);
    answer?.categories.forEach((slug, i) => {
      scores.set(slug, (scores.get(slug) ?? 0) + (i === 0 ? PRIMARY_POINTS : SECONDARY_POINTS) * (answer.weight ?? q.weight ?? 1));
    });
  }
  return scores;
}

/**
 * The persona that holds the top match, so the headline and the first match agree; otherwise
 * the one whose categories have the most points (ties go to the one listed first).
 */
export function pickPersona(scores: Map<string, number>, topSlug?: string): Persona {
  const holder = topSlug ? PERSONAS.find((p) => p.categories.includes(topSlug)) : undefined;
  if (holder) return holder;
  let best = PERSONAS[0];
  let bestPoints = -1;
  for (const persona of PERSONAS) {
    const points = persona.categories.reduce((sum, slug) => sum + (scores.get(slug) ?? 0), 0);
    if (points > bestPoints) [best, bestPoints] = [persona, points];
  }
  return best;
}

/**
 * Up to three categories: the two top scorers, then "the surprise": the strongest category
 * from a group neither of them is in, if it has at least half the top score. Without one,
 * the third top scorer. Slugs missing from `groupOf` (not in the DB) are skipped.
 */
export function pickMatches(scores: Map<string, number>, groupOf: Record<string, string>): QuizMatch[] {
  // Stable sort: equal points keep the order they first scored in
  const ranked = [...scores.entries()].filter(([slug, points]) => points > 0 && groupOf[slug]).sort((a, b) => b[1] - a[1]).map(([slug]) => slug);
  const [first, second, third] = ranked;
  const floor = (scores.get(first) ?? 0) / 2;
  const surprise = ranked.find((slug) => groupOf[slug] !== groupOf[first] && groupOf[slug] !== groupOf[second] && scores.get(slug)! >= floor);
  const matches: QuizMatch[] = [
    { slug: first, kind: "best" },
    { slug: second, kind: "also" },
    surprise ? { slug: surprise, kind: "surprise" } : { slug: third, kind: "also" },
  ];
  return matches.filter((m) => m.slug);
}
