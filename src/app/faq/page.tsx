import { auth } from "@/lib/auth";
import { AskQuestionForm } from "@/components/faq/AskQuestionForm";

const FAQ_ITEMS: { question: string; answer: string }[] = [
  {
    question: "למה הקמנו את Ownit?",
    answer:
      "כדי לחבר בין מוכרים לקונים – בלי מתווכים, בלי עמלות מיותרות. אנחנו רוצים להציע הזדמנות הוגנת וישירה להעברת עסקים.",
  },
  {
    question: "איך זה בכלל עובד?",
    answer:
      "מוכרים מעלים את העסק בשלבים פשוטים, קונים גולשים ומחפשים, ופונים ישירות למוכר – בלי תיווך, רק חיבור ישיר בין אנשים.",
  },
  {
    question: "מה הערך שאנחנו מציעים לקונה?",
    answer:
      "גישה חופשית לאלפי הזדמנויות עסקיות, מכל התחומים – במקום אחד, בלי לשלם למתווך, עם יצירת קשר ישירה עם המוכר.",
  },
  {
    question: "איך אני מוצא את סוג העסק שמתאים לי?",
    answer:
      "זה תלוי בצרכים שלכם – תקציב, מיקום, זמן ותחום עניין. בפלטפורמה ניתן לסנן לפי תחום, מחיר, אזור, הכנסה ועוד, כדי למצוא התאמה מדויקת.",
  },
  {
    question: "מה חשוב לבדוק לפני שקונים עסק?",
    answer:
      "כדאי לבדוק את המספרים, ללמוד על לקוחות וספקים, ולהבין את הסיבה למכירה ואת פוטנציאל הצמיחה. אל תחתמו בלי לבדוק הכל לעומק – עדיף לגלות הכל לפני, לא אחרי.",
  },
  {
    question: "האם כדאי לקחת יועץ לפני קנייה או מכירה של עסק?",
    answer:
      "ברוב המקרים – כן. יועץ טוב יכול לחסוך טעויות יקרות, לראות פרטים שחמקו מכם, ולייעץ על משא ומתן חכם.",
  },
];

export default async function FaqPage() {
  const session = await auth();

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-2xl font-extrabold text-slate-900 md:text-3xl">שאלות ותשובות</h1>
      <p className="mt-2 text-slate-500">כל מה שרציתם לדעת על קנייה ומכירה של עסקים ב-Ownit</p>

      <div className="mt-8 flex flex-col gap-4">
        {FAQ_ITEMS.map((item) => (
          <details
            key={item.question}
            className="group rounded-xl border border-slate-200 p-5 open:border-brand-300"
          >
            <summary className="cursor-pointer list-none font-semibold text-slate-900 marker:content-none">
              <span className="flex items-center justify-between gap-3">
                {item.question}
                <span className="shrink-0 text-brand-600 transition-transform group-open:rotate-45">+</span>
              </span>
            </summary>
            <p className="mt-3 leading-relaxed text-slate-600">{item.answer}</p>
          </details>
        ))}
      </div>

      <AskQuestionForm defaultName={session?.user?.name ?? ""} defaultEmail={session?.user?.email ?? ""} />
    </div>
  );
}
