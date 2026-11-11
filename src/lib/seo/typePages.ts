// Landing pages for one kind of business ("פיצריות למכירה"), at /businesses/type/{Category.slug}.
// The fixed "type" segment can't collide with /businesses/category/{group}/{city} or with a listing URL
// (those always end in a number). Text only, no UI: the page is components/business/search/TypeLanding.

export type FaqItem = { question: string; answer: string; link?: { label: string; href: string } };

export type TypePage = {
  title: string;
  description: string;
  heading: string;
  intro: string;
  /** "8 פיצריות למכירה" / "פיצרייה אחת למכירה" above the results */
  resultsHeading: (count: number) => string;
  faq: FaqItem[];
};

// The site's own label for the publish flow (the navbar's)
const PUBLISH = { label: "פרסום עסק למכירה", href: "/add-business" };

/** The three FAQ answers, worded for one kind of business. */
function faq(k: { one: string; sellIt: string; belongs: string }): FaqItem[] {
  return [
    {
      question: `איך קונים ${k.one} בלי מתווך?`,
      answer: "נכנסים למודעה ומשאירים פרטים. הפנייה עוברת לבעל העסק, ומשם הקשר והמשא ומתן הם ישירות ביניכם.",
    },
    {
      question: `מה כדאי לבדוק לפני שקונים ${k.one}?`,
      answer: `דוחות כספיים, חוזה השכירות ותנאיו, רישיון עסק, מצב הציוד, והאם ${k.belongs} לרשת או לזכיינות. מומלץ להיעזר ברואה חשבון ובעורך דין לפני חתימה.`,
    },
    {
      question: `יש לי ${k.one} ואני רוצה ${k.sellIt}. איך מפרסמים?`,
      answer: `ממלאים את פרטי העסק בטופס "${PUBLISH.label}". אחרי בדיקה של צוות Ownit המודעה עולה לאתר, ופניות של קונים מגיעות אליכם.`,
      link: PUBLISH,
    },
  ];
}

/** Category.slug → its page. Only categories listed here get a /businesses/type page. */
export const TYPE_PAGES: Record<string, TypePage> = {
  pizzeria: {
    title: "פיצריות למכירה – ישירות מהבעלים",
    description:
      "פיצריות פעילות למכירה בכל הארץ, ישירות מהבעלים וללא עמלת תיווך. מחפשים פיצרייה למכירה? כאן תמצאו מודעות עם מיקום ומחיר מבוקש.",
    heading: "פיצריות למכירה – ישירות מהבעלים",
    intro:
      "כאן מרוכזות הפיצריות שמוצעות למכירה ב-Ownit. כל מודעה מתפרסמת על ידי בעל העסק, כך שאתם מדברים איתו ישירות, בלי מתווך באמצע ובלי עמלת תיווך. מחפשים פיצרייה למכירה באזור מסוים? אפשר לסנן לפי עיר או לפי טווח מחיר.",
    resultsHeading: (n) => (n === 1 ? "פיצרייה אחת למכירה" : `${n} פיצריות למכירה`),
    faq: faq({ one: "פיצרייה", sellIt: "למכור אותה", belongs: "הפיצרייה שייכת" }),
  },
  cafe: {
    title: "בתי קפה למכירה – ישירות מהבעלים",
    description:
      "בתי קפה פעילים למכירה בכל הארץ, ישירות מהבעלים וללא עמלת תיווך. מחפשים בית קפה למכירה? כאן תמצאו מודעות עם מיקום ומחיר מבוקש.",
    heading: "בתי קפה למכירה – ישירות מהבעלים",
    intro:
      "כאן מרוכזים בתי הקפה שמוצעים למכירה ב-Ownit. כל מודעה מתפרסמת על ידי בעל העסק, כך שאתם מדברים איתו ישירות, בלי מתווך באמצע ובלי עמלת תיווך. מחפשים בית קפה למכירה באזור מסוים? אפשר לסנן לפי עיר או לפי טווח מחיר.",
    resultsHeading: (n) => (n === 1 ? "בית קפה אחד למכירה" : `${n} בתי קפה למכירה`),
    faq: faq({ one: "בית קפה", sellIt: "למכור אותו", belongs: "בית הקפה שייך" }),
  },
};

/** "/businesses/type/pizzeria" */
export const typePath = (categorySlug: string) => `/businesses/type/${categorySlug}`;

/** The type page for a category, if it has one ("/businesses/type/cafe"), else undefined. */
export const typePathFor = (categorySlug: string) => (TYPE_PAGES[categorySlug] ? typePath(categorySlug) : undefined);
