// The buyer FAQ at the bottom of /businesses ("שאלות נפוצות על קניית עסק"). One source for the
// visible section and its FAQPage JSON-LD, so the two always match word for word. No UI.

/** A piece of an answer: plain text, or a link with its anchor text. */
export type FaqPart = string | { href: string; text: string };
export type BuyerFaqItem = { question: string; answer: FaqPart[] };

export const BUYER_FAQ: BuyerFaqItem[] = [
  {
    question: "איך קונים עסק בלי מתווך?",
    answer: [
      "מוצאים עסק שמתאים לכם לפי תחום, אזור ומחיר, ושולחים פנייה ישירות מדף המודעה. צוות Ownit בודק שהפנייה רלוונטית ומעביר אותה לבעל העסק, וההמשך מתנהל ביניכם, בלי מתווך ובלי עמלת תיווך.",
    ],
  },
  {
    question: "כמה עולה לחפש ולפנות לעסקים ב-Ownit?",
    answer: ["לקונים זה בחינם: חיפוש, צפייה במודעות, שליחת פניות והגדרת התראות על עסקים חדשים."],
  },
  {
    question: "כמה עולה לקנות עסק?",
    answer: [
      "המחיר תלוי בתחום, ברווחיות, במיקום ובציוד. אפשר לראות טווחי מחירים לפי סוג עסק ב",
      { href: "/guides/business-price-index", text: "מדד מחירי העסקים" },
      " שלנו.",
    ],
  },
  {
    question: "איך יודעים כמה שווה עסק למכירה?",
    answer: [
      "בדרך כלל מסתכלים על הרווח השנתי, על המוניטין, על הציוד ועל חוזה השכירות. ב",
      { href: "/calculator", text: "מחשבון שווי העסק" },
      " אפשר לקבל הערכה ראשונית, וב",
      { href: "/guides/small-business-valuation", text: "מדריך הערכת השווי" },
      " מוסבר איך זה מחושב.",
    ],
  },
  {
    question: "מה חשוב לבדוק לפני שקונים עסק?",
    answer: [
      "דוחות כספיים ותזרים של השנים האחרונות, חוזה השכירות ואפשרות להעביר אותו, רישיונות, חובות פתוחים ועובדים. ואת כל זה כדאי לעגן ב",
      { href: "/guides/business-sale-agreement", text: "הסכם מכירה מסודר" },
      ".",
    ],
  },
  {
    question: "אני רוצה למכור את העסק שלי, איך מפרסמים?",
    answer: [{ href: "/add-business", text: "מפרסמים מודעה" }, " ב-Ownit בכמה דקות, בלי עמלת הצלחה על המכירה."],
  },
];

/** An answer as plain text (the JSON-LD form): the link anchors stay, the links go. */
export const faqAnswerText = (answer: FaqPart[]) => answer.map((p) => (typeof p === "string" ? p : p.text)).join("");
