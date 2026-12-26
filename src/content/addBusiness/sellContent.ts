import { FAQ_ITEMS } from "@/components/faq/faqItems";
import { GO_LIVE_TEXT, INQUIRY_PROMISE, PRICING_PLANS, planPriceText } from "@/lib/pricing";

// Text of /sell-business and its FAQPage structured data, and the meta description of /add-business.
// Pricing comes from lib/pricing, like the main FAQ. Every claim here has to match what the product does.

/** Meta description of /add-business */
export const ADD_BUSINESS_DESCRIPTION =
  "פרסמו את העסק שלכם למכירה ב-Ownit מול קונים רציניים. מדברים ישירות עם הקונה, בחבילת פרסום לארבעה חודשים ובלי עמלת תיווך על המכירה.";

/** "כמה זה עולה": the direct answer and the lines under it (the packages in full on /pricing). */
export const PRICING = {
  answer: "הפרסום הוא בחבילה ל-4 חודשים בתשלום מראש, עד 4 תשלומים, ואין עמלת תיווך על המכירה.",
  lines: [
    `${PRICING_PLANS.map((p) => `${p.name}: ${planPriceText(p)}`).join(" · ")}, עד 4 תשלומים. המחירים כוללים מע״מ.`,
    INQUIRY_PROMISE,
    GO_LIVE_TEXT,
    "התשלום על חבילה סופי ואינו מוחזר בשום מקרה.",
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
