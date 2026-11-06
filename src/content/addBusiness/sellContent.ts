import { FAQ_ITEMS } from "@/components/faq/faqItems";
import { formatPrice } from "@/lib/format";
import { PAYMENTS_ENABLED } from "@/lib/payments/enabled";
import { monthsLabel, PLAN_INCLUDES, PLANS, SOLD_STOPS_BILLING } from "@/lib/plans";

// Text under the wizard on /add-business, and its FAQPage structured data.
// Pricing follows the site, like the main FAQ: the plans once payments are on (lib/payments/enabled),
// and only the no-commission fact until then. Every claim here has to match what the product does.

/** Meta description: mentions the monthly payment only where the site actually charges it. */
export const ADD_BUSINESS_DESCRIPTION = PAYMENTS_ENABLED
  ? "פרסמו את העסק שלכם למכירה ב-Ownit מול קונים רציניים. מדברים ישירות עם הקונה, בתשלום חודשי קבוע ובלי עמלת תיווך."
  : "פרסמו את העסק שלכם למכירה ב-Ownit מול קונים רציניים. מדברים ישירות עם הקונה, ובלי עמלת תיווך על המכירה.";

/** "כמה זה עולה": the direct answer and the lines under it. */
export const PRICING = PAYMENTS_ENABLED
  ? {
      answer: "הפרסום הוא בתשלום חודשי לפי מסלול, ואין עמלת תיווך על המכירה.",
      lines: [
        ...PLANS.map((p) => `${formatPrice(p.monthlyPrice)} לחודש בהתחייבות ל-${monthsLabel(p.months)}.`),
        `המחירים כוללים מע״מ, וכל מסלול כולל: ${PLAN_INCLUDES.join(", ")}.`,
        SOLD_STOPS_BILLING.body,
      ],
    }
  : {
      answer: "Ownit לא לוקחת עמלת תיווך: לא אחוז מהמחיר ולא תשלום על המכירה עצמה.",
      lines: ["את המחיר ואת תנאי העסקה אתם סוגרים ישירות מול הקונה."],
    };

/** Questions also answered on /faq are taken from there word for word, so the two never differ. */
const fromSiteFaq = (question: string) => FAQ_ITEMS.filter((item) => item.question === question);

export const SELL_FAQ: { question: string; answer: string }[] = [
  {
    question: "האם Ownit לוקחת עמלה כשהעסק נמכר?",
    answer: "לא. אין עמלת תיווך על המכירה. את המחיר ואת תנאי העסקה אתם סוגרים ישירות מול הקונה.",
  },
  {
    question: "מה קורה אחרי שמפרסמים את העסק?",
    answer: "צוות Ownit בודק את המודעה לפני שהיא עולה לאתר. כשהיא מאושרת, תקבלו מייל עם קישור אליה, והיא מופיעה לקונים בחיפוש.",
  },
  ...fromSiteFaq("מה קורה אחרי שקונה שולח פנייה על העסק שלי?"),
  ...fromSiteFaq("אפשר לפרסם את העסק בדיסקרטיות?"),
];
