import type { Metadata } from "next";
import { socialMetadata } from "@/lib/seo/social";
import { auth } from "@/lib/auth";
import { AskQuestionForm } from "@/components/faq/AskQuestionForm";
import { FaqList } from "@/components/faq/FaqList";
import { FAQ_ITEMS } from "@/components/faq/faqItems";
import { JsonLd } from "@/components/seo/JsonLd";
import { faqJsonLd } from "@/lib/seo/jsonLd";

const TITLE = "שאלות ותשובות";
const DESCRIPTION = "תשובות לשאלות נפוצות על קנייה ומכירה של עסקים ב-Ownit: איך מפרסמים, איך פונים למוכר ומה כדאי לבדוק לפני שקונים.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...socialMetadata({ title: `${TITLE} | Ownit`, description: DESCRIPTION, url: "/faq" }),
  alternates: { canonical: "/faq" },
};

export default async function FaqPage() {
  const session = await auth();

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <JsonLd data={faqJsonLd(FAQ_ITEMS)} />
      <h1 className="text-2xl font-extrabold text-slate-900 md:text-3xl">שאלות ותשובות</h1>
      <p className="mt-2 text-slate-500">כל מה שרציתם לדעת על קנייה ומכירה של עסקים ב-Ownit</p>

      <FaqList className="mt-8" />

      <AskQuestionForm defaultName={session?.user?.name ?? ""} defaultEmail={session?.user?.email ?? ""} />
    </div>
  );
}
