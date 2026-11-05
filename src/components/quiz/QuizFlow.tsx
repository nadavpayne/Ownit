"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BUDGET_QUESTION, PERSONALITY_QUESTIONS, REGION_QUESTION, TIMEFRAME_QUESTION } from "@/lib/quiz/questions";

// Every step as a title and its choices: the personality questions, then budget, region, timeframe
const STEPS = [
  ...PERSONALITY_QUESTIONS.map((q) => ({ id: q.id, title: q.title, choices: q.answers.map((a) => ({ value: a.id, label: a.label })) })),
  ...[BUDGET_QUESTION, REGION_QUESTION, TIMEFRAME_QUESTION].map((q) => ({ id: q.id, title: q.title, choices: [...q.options] })),
];

/** One question per screen; picking an answer moves on, and the last one opens the result. */
export function QuizFlow() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [picks, setPicks] = useState<Record<string, string>>({});
  const current = STEPS[step];

  function choose(value: string) {
    const next = { ...picks, [current.id]: value };
    setPicks(next);
    if (step < STEPS.length - 1) setStep(step + 1);
    else router.push(`/quiz/result?${new URLSearchParams(next).toString()}`);
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-2 flex items-center justify-between text-sm text-slate-500">
        <span>
          שאלה {step + 1} מתוך {STEPS.length}
        </span>
        {step > 0 && (
          <button type="button" onClick={() => setStep(step - 1)} className="font-medium text-brand-700 hover:underline">
            → חזרה
          </button>
        )}
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
        <div className="h-full rounded-full bg-brand-600 transition-[width]" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
      </div>

      <fieldset key={current.id} className="mt-8">
        <legend className="text-xl font-extrabold text-slate-900 md:text-2xl">{current.title}</legend>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {current.choices.map((choice) => (
            <button
              key={choice.value}
              type="button"
              onClick={() => choose(choice.value)}
              aria-pressed={picks[current.id] === choice.value}
              className="rounded-2xl border border-slate-200 bg-white px-5 py-4 text-right text-base font-semibold text-slate-800 transition-colors hover:border-brand-500 hover:bg-brand-50 aria-pressed:border-brand-500 aria-pressed:bg-brand-50"
            >
              {choice.label}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
