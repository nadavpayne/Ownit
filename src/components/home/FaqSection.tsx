"use client";

import { useSession } from "next-auth/react";
import { AskQuestionForm } from "@/components/faq/AskQuestionForm";
import { FaqList } from "@/components/faq/FaqList";

// Bottom of the home page. The session is read on the client so the home page itself stays
// cacheable; the form remounts once the session loads so a signed-in user's details are prefilled.
export function FaqSection() {
  const { data: session, status } = useSession();

  return (
    <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-4 pb-16">
      <h2 className="text-2xl font-extrabold text-slate-900">שאלות ותשובות</h2>
      <p className="mt-2 text-slate-500">כל מה שרציתם לדעת על קנייה ומכירה של עסקים ב-Ownit</p>

      <FaqList className="mt-6" />

      <AskQuestionForm
        key={status}
        defaultName={session?.user?.name ?? ""}
        defaultEmail={session?.user?.email ?? ""}
      />
    </section>
  );
}
