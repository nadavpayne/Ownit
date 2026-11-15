"use client";

import { useSession } from "next-auth/react";
import { AskQuestionForm } from "@/components/faq/AskQuestionForm";
import { FaqList } from "@/components/faq/FaqList";

// Bottom of the home page. The session is read on the client so the home page itself stays
// cacheable; the form remounts once the session loads so a signed-in user's details are prefilled.
export function FaqSection() {
  const { data: session, status } = useSession();

  return (
    // The home page guides follow it, so it keeps the same 48px gap below as the sections above
    <section id="faq" className="mx-auto mb-12 max-w-4xl scroll-mt-20 px-4">
      {/* Collapsed by default; tapping the heading opens the questions and the ask form. */}
      <details className="group/faq rounded-2xl border-2 border-brand-500 bg-white p-5 transition-colors hover:border-brand-700 md:p-7">
        <summary className="cursor-pointer list-none marker:content-none">
          <span className="flex items-center justify-between gap-3">
            <h2 className="text-2xl font-extrabold text-slate-900">שאלות ותשובות</h2>
            <svg
              aria-hidden
              viewBox="0 0 20 20"
              fill="currentColor"
              className="size-6 shrink-0 text-brand-600 transition-transform group-open/faq:rotate-180"
            >
              <path
                fillRule="evenodd"
                d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.17l3.71-3.94a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z"
                clipRule="evenodd"
              />
            </svg>
          </span>
          <p className="mt-2 text-slate-500">כל מה שרציתם לדעת על קנייה ומכירה של עסקים ב‑Ownit</p>
        </summary>

        <FaqList className="mt-6" />

        <AskQuestionForm
          key={status}
          defaultName={session?.user?.name ?? ""}
          defaultEmail={session?.user?.email ?? ""}
        />
      </details>
    </section>
  );
}
