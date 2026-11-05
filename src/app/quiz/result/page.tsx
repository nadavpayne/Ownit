import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { parseQuizAnswers, quizAnswersToQuery } from "@/lib/quiz/scoring";
import { budgetPriceRange, getFittingListings, getQuizResult } from "@/lib/quiz/quizQueries";
import { MATCH_KIND_LABELS } from "@/lib/quiz/record";
import { browsePath } from "@/lib/seo/slugs";
import { BusinessCard } from "@/components/business/BusinessCard";
import { QuizContactForm } from "@/components/quiz/QuizContactForm";

// The answers are in the URL, so every result is its own page: keep them out of search results
export const metadata: Metadata = { title: "התוצאה שלך: איזה עסק מתאים לך", robots: { index: false } };

export default async function QuizResultPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const answers = parseQuizAnswers((key) => {
    const value = query[key];
    return Array.isArray(value) ? value[0] : value;
  });
  if (!answers) redirect("/quiz");

  const { persona, matches } = await getQuizResult(answers);
  const listings = await getFittingListings(matches.map((m) => m.slug), answers);
  const top = matches[0];
  const hiddenAnswers = Object.fromEntries(new URLSearchParams(quizAnswersToQuery(answers)));

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-10">
      <section className="rounded-3xl bg-navy-900 px-6 py-10 text-center text-white">
        <p className="text-sm font-semibold text-white/70">יצא לך:</p>
        <p className="mt-2 text-5xl" aria-hidden="true">{persona.emoji}</p>
        <h1 className="mt-3 text-3xl font-extrabold md:text-4xl">{persona.name}</h1>
        <p className="mx-auto mt-4 max-w-xl leading-relaxed text-white/85">{persona.blurb}</p>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-bold text-slate-900">העסקים שהכי מתאימים לך</h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-3">
          {matches.map((m) => (
            <li key={m.slug}>
              <Link
                href={browsePath({ category: m.category.group.slug })}
                className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-brand-500 hover:bg-brand-50"
              >
                <span className="text-xs font-bold text-brand-700">{MATCH_KIND_LABELS[m.kind]}</span>
                <span className="mt-1 text-lg font-extrabold text-slate-900">{m.category.name}</span>
                <span className="mt-auto pt-3 text-sm text-slate-500">
                  {m.fitting > 0 ? `${m.fitting === 1 ? "עסק אחד מתאים" : `${m.fitting} עסקים מתאימים`} לתקציב ולאזור שלך` : "אין כרגע באתר, נעדכן אותך כשייכנס"}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      {listings.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-bold text-slate-900">זמינים עכשיו ב-Ownit</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((b) => (
              <BusinessCard key={b.id} business={b} rowOnMobile />
            ))}
          </div>
        </section>
      )}

      <section className="mt-10">
        <QuizContactForm
          answers={hiddenAnswers}
          alert={top ? { groupId: top.category.group.id, groupName: top.category.group.name, priceRange: budgetPriceRange(answers.budget) } : null}
        />
      </section>

      <p className="mt-8 text-center text-sm">
        <Link href="/quiz" className="font-semibold text-brand-700 hover:underline">
          לעשות את המבחן מחדש
        </Link>
      </p>
    </div>
  );
}
