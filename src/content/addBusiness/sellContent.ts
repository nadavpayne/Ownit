import { FAQ_ITEMS } from "@/components/faq/faqItems";
import { formatPrice } from "@/lib/format";
import { GO_LIVE_TEXT, PRICING_PLANS, periodLabel } from "@/lib/pricing";

// Text under the wizard on /add-business, and its FAQPage structured data.
// Pricing comes from lib/pricing, like the main FAQ. Every claim here has to match what the product does.

/** Meta description */
export const ADD_BUSINESS_DESCRIPTION =
  "פרסמו את העסק שלכם למכירה ב-Ownit מול קונים רציניים. מדברים ישירות עם הקונה, בחבילת פרסום לשלושה חודשים ובלי עמלת תיווך על המכירה.";

/** "כמה זה עולה": the direct answer and the lines under it (the packages in full on /pricing). */
export const PRICING = {
  answer: "הפרסום הוא בחבילה ל-3 חודשים בתשלום אחד מראש, ואין עמלת תיווך על המכירה.",
  lines: [
    `${PRICING_PLANS.map((p) => `${p.name}: ${formatPrice(p.price)}`).join(" · ")}, לתקופה של ${periodLabel(PRICING_PLANS[0])}, עד ${PRICING_PLANS[0].maxInstallments} תשלומים ללא ריבית. המחירים כוללים מע״מ.`,
    GO_LIVE_TEXT,
    "התשלום על חבילה סופי ואינו מוחזר מרגע שהמודעה עלתה לאתר.",
  ],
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
