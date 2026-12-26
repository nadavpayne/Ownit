import type { Metadata } from "next";
import Link from "next/link";
import { PRICING, SELL_FAQ } from "@/content/addBusiness/sellContent";
import { FaqList } from "@/components/faq/FaqList";
import { JsonLd } from "@/components/seo/JsonLd";
import { Button } from "@/components/ui/Button";
import { breadcrumbJsonLd, faqJsonLd } from "@/lib/seo/jsonLd";
import { socialMetadata } from "@/lib/seo/social";

const TITLE = "איך מוכרים עסק ב-Ownit";
const DESCRIPTION =
  "איך מוכרים עסק ב-Ownit: שלבי הפרסום, מה כדאי להכין מראש, כמה עולה חבילת פרסום ותשובות לשאלות נפוצות. בלי עמלת תיווך על המכירה.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...socialMetadata({ title: `${TITLE} | Ownit`, description: DESCRIPTION, url: "/sell-business" }),
  alternates: { canonical: "/sell-business" },
};

const STEPS = [
  {
    title: "מפרסמים את העסק.",
    text: "ממלאים טופס קצר בשלבים: תחום, מיקום, מחיר, תיאור, נתונים כספיים ותמונות. צוות Ownit בודק את המודעה לפני שהיא עולה לאתר.",
  },
  {
    title: "קונים משאירים פנייה.",
    text: "קונה שמתעניין בעסק משאיר פרטים במודעה. הפנייה מגיעה קודם לצוות Ownit, שבודק שהיא רלוונטית.",
  },
  {
    title: "מדברים ישירות עם הקונה.",
    text: "פנייה רלוונטית מועברת אליכם, ומשם אתם ממשיכים את השיחה עם הקונה בעצמכם.",
  },
  {
    title: "סוגרים בלי עמלת תיווך.",
    text: "את המחיר ואת התנאים אתם סוגרים מול הקונה. Ownit לא לוקחת אחוז מהמכירה.",
  },
];

const PREPARE = [
  {
    title: "דוחות כספיים.",
    text: "דוחות מע״מ, דוח רווח והפסד או דוח שנתי. עסק שמצרף אותם יכול לקבל תג \"מחזור מאומת\".",
  },
  { title: "מחזור ורווח.", text: "המחזור השנתי והרווח החודשי לבעלים עוזרים לקונים להבין מה העסק מכניס." },
  { title: "פרטי השכירות.", text: "כמה משלמים בחודש ומה תנאי החוזה. זו אחת השאלות הראשונות של קונים." },
  { title: "הסיבה למכירה.", text: "קונים רוצים לדעת אותה, ותשובה פשוטה וכנה עדיפה." },
  { title: "תמונות.", text: "התמונה הראשונה היא זו שמופיעה בכרטיס העסק, אז כדאי לשים בה את הטובה ביותר." },
];

function PublishCta() {
  return (
    <Link href="/add-business" className="mt-6 inline-block">
      <Button>פרסום העסק</Button>
    </Link>
  );
}

/**
 * How selling works, who it's for, what to prepare, pricing and a FAQ. Its own page and not under the
 * form: /add-business sends signed-out visitors to /register, so search engines never saw the text there.
 */
export default function SellBusinessPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 text-slate-700">
      <JsonLd data={breadcrumbJsonLd([{ name: "דף הבית", path: "/" }, { name: TITLE, path: "/sell-business" }])} />
      <JsonLd data={faqJsonLd(SELL_FAQ)} />
      <h1 className="text-2xl font-extrabold text-slate-900 md:text-3xl">{TITLE}</h1>
      <p className="mt-3 font-semibold leading-relaxed text-slate-900">
        מפרסמים את העסק, צוות Ownit מעביר אליכם פניות של קונים רלוונטיים, ואתם סוגרים את העסקה ישירות מול הקונה.
      </p>
      <ol className="mt-4 list-decimal space-y-2 ps-6 leading-relaxed">
        {STEPS.map((step) => (
          <li key={step.title}>
            <strong className="font-semibold text-slate-900">{step.title}</strong> {step.text}
          </li>
        ))}
      </ol>
      <PublishCta />

      <h2 className="mt-12 text-2xl font-extrabold text-slate-900">למי זה מתאים</h2>
      <p className="mt-3 font-semibold leading-relaxed text-slate-900">לכל מי שמוכר עסק בישראל, כמעט מכל תחום.</p>
      <p className="mt-3 leading-relaxed">
        ב-Ownit מתפרסמים מסעדות, בתי קפה, קיוסקים ומינימרקטים, פיצריות, עסקי יופי וטיפוח, חנויות, חנויות אינטרנטיות ומפעלים. אפשר לפרסם גם שותפות, זכיינות או עסק להשכרה. אם אין קטגוריה מדויקת לעסק שלכם, בחרו את הקרובה ביותר.
      </p>

      <h2 className="mt-12 text-2xl font-extrabold text-slate-900">מה כדאי להכין לפני שמפרסמים</h2>
      <p className="mt-3 font-semibold leading-relaxed text-slate-900">
        כדאי להכין את המספרים, את פרטי השכירות, את הסיבה למכירה ותמונות טובות של העסק.
      </p>
      <ul className="mt-4 list-disc space-y-2 ps-6 leading-relaxed">
        {PREPARE.map((item) => (
          <li key={item.title}>
            <strong className="font-semibold text-slate-900">{item.title}</strong> {item.text}
          </li>
        ))}
      </ul>
      <p className="mt-4 leading-relaxed">
        לא בטוחים איזה מחיר לבקש? אפשר להיעזר ב
        <Link href="/calculator" className="font-semibold text-brand-700 underline-offset-2 hover:underline">
          מחשבון השווי
        </Link>
        , שנותן טווח שווי ראשוני לפי תחום, מחזור ורווח.
      </p>

      <h2 className="mt-12 text-2xl font-extrabold text-slate-900">כמה זה עולה</h2>
      <p className="mt-3 font-semibold leading-relaxed text-slate-900">{PRICING.answer}</p>
      {PRICING.lines.map((line) => (
        <p key={line} className="mt-2 leading-relaxed">
          {line}
        </p>
      ))}
      <p className="mt-2 leading-relaxed">
        כל החבילות וההטבות בעמוד{" "}
        <Link href="/pricing" className="font-semibold text-brand-700 underline-offset-2 hover:underline">
          המחירים
        </Link>
        , והתנאים המלאים ב
        <Link href="/terms#paid-listings" className="font-semibold text-brand-700 underline-offset-2 hover:underline">
          תקנון
        </Link>
        .
      </p>

      <h2 className="mt-12 text-2xl font-extrabold text-slate-900">שאלות נפוצות על פרסום עסק</h2>
      <FaqList className="mt-5" items={SELL_FAQ} />
      <p className="mt-8 leading-relaxed">
        רוצים להעמיק? קראו את{" "}
        <Link href="/guides/selling-a-business-in-israel" className="font-semibold text-brand-700 underline-offset-2 hover:underline">
          המדריך המלא למכירת עסק
        </Link>{" "}
        ואת המדריך{" "}
        <Link href="/guides/advertise-business-for-sale" className="font-semibold text-brand-700 underline-offset-2 hover:underline">
          איך לכתוב מודעה שעובדת
        </Link>
        .
      </p>
      <PublishCta />
    </article>
  );
}
