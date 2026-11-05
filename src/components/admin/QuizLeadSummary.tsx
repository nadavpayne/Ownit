import Link from "next/link";
import { browsePath } from "@/lib/seo/slugs";
import { MATCH_KIND_LABELS, quizAnswerLines, type QuizRecord } from "@/lib/quiz/record";

/** A quiz lead's result and answers, in place of the listing on the admin lead page. */
export function QuizLeadSummary({ record }: { record: QuizRecord }) {
  return (
    <div className="flex flex-col gap-3 text-sm">
      <p className="font-semibold text-slate-900">יצא: {record.persona.name}</p>
      <ul className="flex flex-col gap-1">
        {record.matches.map((m) => (
          <li key={m.slug}>
            <span className="text-slate-500">{MATCH_KIND_LABELS[m.kind]}: </span>
            <Link href={browsePath({ category: m.groupSlug })} className="font-semibold text-brand-700 hover:underline">
              {m.name}
            </Link>
            <span className="text-slate-500"> · {m.fitting} זמינים</span>
          </li>
        ))}
      </ul>
      <dl className="flex flex-col gap-2 border-t border-slate-100 pt-3">
        {quizAnswerLines(record.answers).map((line) => (
          <div key={line.question}>
            <dt className="text-xs text-slate-500">{line.question}</dt>
            <dd className="font-medium text-slate-800">{line.answer}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
