// What a quiz lead stores in Lead.quizResult, and its readable form for the admin.

import { BUDGET_LABELS, TIMEFRAME_LABELS } from "@/lib/leads";
import { BUDGET_QUESTION, PERSONALITY_QUESTIONS, REGION_QUESTION, TIMEFRAME_QUESTION } from "@/lib/quiz/questions";
import type { MatchKind, QuizAnswers } from "@/lib/quiz/scoring";

export type QuizRecord = {
  answers: QuizAnswers;
  persona: { id: string; name: string };
  matches: { slug: string; kind: MatchKind; name: string; groupSlug: string; groupName: string; fitting: number }[];
};

export const MATCH_KIND_LABELS: Record<MatchKind, string> = {
  best: "ההתאמה שלך",
  also: "גם מתאים לך",
  surprise: "ההפתעה",
};

/** The JSON stored on the lead. */
export function toQuizRecord(
  answers: QuizAnswers,
  result: { persona: { id: string; name: string }; matches: { slug: string; kind: MatchKind; fitting: number; category: { name: string; group: { slug: string; name: string } } }[] }
): QuizRecord {
  return {
    answers,
    persona: { id: result.persona.id, name: result.persona.name },
    matches: result.matches.map((m) => ({
      slug: m.slug,
      kind: m.kind,
      name: m.category.name,
      groupSlug: m.category.group.slug,
      groupName: m.category.group.name,
      fitting: m.fitting,
    })),
  };
}

/** Each question with the answer picked, in quiz order. */
export function quizAnswerLines(answers: QuizAnswers): { question: string; answer: string }[] {
  const region = REGION_QUESTION.options.find((o) => o.value === answers.region)?.label ?? answers.region;
  return [
    ...PERSONALITY_QUESTIONS.map((q) => ({
      question: q.title,
      answer: q.answers.find((a) => a.id === answers.picks[q.id])?.label ?? "—",
    })),
    { question: BUDGET_QUESTION.title, answer: BUDGET_LABELS[answers.budget] },
    { question: REGION_QUESTION.title, answer: region },
    { question: TIMEFRAME_QUESTION.title, answer: TIMEFRAME_LABELS[answers.timeframe] },
  ];
}

/** Lead.quizResult as a QuizRecord, or null on a regular listing lead. */
export function asQuizRecord(value: unknown): QuizRecord | null {
  return value && typeof value === "object" && "persona" in value ? (value as QuizRecord) : null;
}
