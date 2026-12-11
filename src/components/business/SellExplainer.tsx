import Link from "next/link";
import { PRICING, SELL_FAQ } from "@/content/addBusiness/sellContent";
import { FaqList } from "@/components/faq/FaqList";

const STEPS = [
  {
    title: "מפרסמים את העסק.",
    text: "ממלאים את הטופס שלמעלה בשלבים: תחום, מיקום, מחיר, תיאור, נתונים כספיים ותמונות. צוות Ownit בודק את המודעה לפני שהיא עולה לאתר.",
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

/** How selling works, who it's for, what to prepare, pricing and a FAQ, under the add-business wizard. */
export function SellExplainer() {
  return (
    <section aria-labelledby="how-to-sell" className="mx-auto max-w-3xl px-4 py-12 text-slate-700">
      <h2 id="how-to-sell" className="text-2xl font-extrabold text-slate-900">
        איך מוכרים עסק ב-Ownit
      </h2>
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
        לא בטוחים איזה מחיר לבקש? בשלב המחיר בטופס אפשר להיעזר ב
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
    </section>
  );
}
