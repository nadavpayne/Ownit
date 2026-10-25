import { SHOW_DRAFTS } from "@/lib/drafts";
import { formatPrice } from "@/lib/format";
import { PLANS, SOLD_STOPS_BILLING } from "@/lib/plans";
import { PAYMENTS_ENABLED } from "@/lib/payments/enabled";

// Shared by the FAQ page, the FAQ section at the bottom of the home page and the FAQPage
// structured data on /faq, so the visible answers and the structured ones never drift apart.
// `todo` answers still need the owner's input: they show only where drafts do (see lib/drafts).

type FaqItem = { question: string; answer: string; todo?: true };

/** The cost answer follows the site: the plan prices once payments are on, free until then. */
const COST_ANSWER = PAYMENTS_ENABLED
  ? `${PLANS.map((p) => `${formatPrice(p.monthlyPrice)} לחודש בהתחייבות ל-${p.months} חודשים`).join(", ")} (המחירים כוללים מע״מ). ` +
    `תנאי הפרסום זהים בכל המסלולים, ואין עמלה על המכירה. ${SOLD_STOPS_BILLING.body}`
  : "כרגע פרסום עסק ב-Ownit הוא ללא עלות, ואין עמלה על המכירה.";

const ALL_ITEMS: FaqItem[] = [
  {
    question: "למה הקמנו את Ownit?",
    answer:
      "כדי לחבר בין מוכרים לקונים – בלי מתווכים, בלי עמלות מיותרות. אנחנו רוצים להציע הזדמנות הוגנת וישירה להעברת עסקים.",
  },
  {
    question: "איך זה בכלל עובד?",
    answer:
      "מוכרים מעלים את העסק בשלבים פשוטים, וקונים גולשים ומסננים לפי תחום, אזור ומחיר. כשקונה מתעניין בעסק הוא משאיר פנייה, צוות Ownit בודק אותה ומעביר אותה למוכר – בלי מתווך ובלי עמלת תיווך.",
  },
  {
    question: "כמה עולה לפרסם עסק?",
    answer: COST_ANSWER,
  },
  {
    question: "מה זה תג \"מחזור מאומת\" ואיך מקבלים אותו?",
    answer:
      "בשלב האחרון של פרסום העסק אפשר לצרף מסמכים כספיים: דוחות מע״מ, דוח רווח והפסד חתום על ידי רו״ח או דוח שנתי (PDF, JPG או PNG, עד 5 קבצים). צוות Ownit בודק את המסמכים יחד עם אישור המודעה, ואם הם מאמתים את המחזור, המודעה מקבלת תג \"מחזור מאומת\". המסמכים נשמרים באחסון פרטי, רק אתם וצוות Ownit יכולים לפתוח אותם, והם לא מתפרסמים ולא מועברים לקונים.",
  },
  {
    question: "אפשר לפרסם את העסק בדיסקרטיות?",
    answer:
      "חלקית. פרטי הקשר שלכם לא מוצגים במודעה – קונים פונים דרך צוות Ownit ולא ישירות אליכם. את הכתובת המדויקת אפשר לבחור להציג רק לצוות Ownit, ואתם קובעים מה לכתוב בכותרת ובתיאור ואילו תמונות להעלות.",
  },
  {
    question: "מה קורה אחרי שקונה שולח פנייה על העסק שלי?",
    answer:
      "הפנייה מגיעה קודם לצוות Ownit. אנחנו בודקים אותה, ואם היא רלוונטית מעבירים אותה אליכם כדי שתוכלו להמשיך את השיחה עם הקונה.",
  },
  {
    question: "האם חותמים על הסכם סודיות (NDA)?",
    answer: "TODO: תשובה בהמתנה לבעל האתר – האם ומתי קונה חותם על הסכם סודיות לפני קבלת מידע מפורט.",
    todo: true,
  },
  {
    question: "האם השימוש ב-Ownit עולה כסף לקונים?",
    answer: "לא. החיפוש, הצפייה במודעות והפנייה על עסק הם בחינם לקונים.",
  },
  {
    question: "איך מקבלים התראה כשעולה עסק חדש שמתאים לי?",
    answer:
      "בעמוד \"עסקים למכירה\" בוחרים סינון – תחום, עיר, סוג או טווח מחירים – ולוחצים \"שמירת חיפוש\" (צריך להיות מחוברים). כשיעלה עסק חדש שמתאים לחיפוש, תקבלו עדכון במייל.",
  },
  {
    question: "מה הערך שאנחנו מציעים לקונה?",
    answer:
      "גישה חופשית לעסקים למכירה מכל התחומים, במקום אחד, בלי לשלם דמי תיווך. כל פנייה עוברת דרך צוות Ownit, שמעביר אותה למוכר.",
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

/** The FAQ as shown here: TODO answers are left out on the live site. */
export const FAQ_ITEMS = ALL_ITEMS.filter((item) => !item.todo || SHOW_DRAFTS);
