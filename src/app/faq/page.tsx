import { auth } from "@/lib/auth";
import { AskQuestionForm } from "@/components/faq/AskQuestionForm";
import { FaqList } from "@/components/faq/FaqList";

export default async function FaqPage() {
  const session = await auth();

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-2xl font-extrabold text-slate-900 md:text-3xl">שאלות ותשובות</h1>
      <p className="mt-2 text-slate-500">כל מה שרציתם לדעת על קנייה ומכירה של עסקים ב-Ownit</p>

      <FaqList className="mt-8" />

      <AskQuestionForm defaultName={session?.user?.name ?? ""} defaultEmail={session?.user?.email ?? ""} />
    </div>
  );
}
