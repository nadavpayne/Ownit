// Landing pages for one kind of business ("פיצריות למכירה"), at /businesses/type/{slug}. A page covers
// one or more categories (מאפיות: מאפייה, בורקס and קונדיטוריה). The fixed "type" segment can't collide with
// /businesses/category/{group}/{city} or with a listing URL (those always end in a number).
// Text only, no UI: the page is components/business/search/TypeLanding.

/** Text that may hold one link: `link.label` appears in `text` and becomes the link. */
export type Rich = { text: string; link?: { label: string; href: string } };

export type FaqItem = { question: string; answer: string; link?: Rich["link"] };

/** A guide section under the listings: H2 (or H3 when `level` is 3) and its paragraphs. */
export type GuideSection = { heading: string; level?: 2 | 3; paragraphs: Rich[] };

export type TypePage = {
  /** Category.slug values the page lists */
  categories: string[];
  /** The page's short name in links: "פיצריות למכירה" */
  linkName: string;
  title: string;
  description: string;
  heading: string;
  intro: string;
  /** The H2 above the results */
  resultsHeading: (count: number) => string;
  /** A line right under the results */
  afterResults?: Rich;
  guide?: GuideSection[];
  faq: FaqItem[];
  /** The FAQ's H2, "שאלות נפוצות" unless given */
  faqHeading?: string;
  author?: string;
  disclaimer?: string;
};

/** Live listings a type page needs before it's indexed, in the sitemap or linked (same as a category page). */
export const TYPE_PAGE_MIN_LISTINGS = 2;

// The site's own label for the publish flow (the navbar's)
const PUBLISH = { label: "פרסום עסק למכירה", href: "/add-business" };
const RESTAURANTS = "/businesses/category/restaurants";

/** The three FAQ answers of the pizzerias and cafés pages, worded for one kind of business. */
function faq(k: { one: string; sellIt: string; belongs: string }): FaqItem[] {
  return [
    {
      question: `איך קונים ${k.one} בלי מתווך?`,
      answer: "נכנסים למודעה ומשאירים פרטים. צוות Ownit בודק את הפנייה ומעביר אותה לבעל העסק, ומשם הקשר והמשא ומתן הם ישירות ביניכם.",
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

// Bakeries: the "מאפיה / מאפייה למכירה" brief of 12.11.2026. Claims the brief marked SOURCE NEEDED
// (licensing rules) are left out until checked against an official source.
const BAKERY_ANSWERS = {
  how: "ב-Ownit המודעות מתפרסמות על ידי בעלי המאפיות עצמם: שולחים פנייה דרך המודעה, צוות Ownit בודק אותה ומעביר למוכר, ומשם ממשיכים ישירות מולו, בלי מתווך ובלי עמלת תיווך.",
  check: "את מצב הציוד והתנורים, את חוזה השכירות, את רישיון העסק והאישורים, את צוות העובדים ואת המחזור והרווח בפועל לפי מסמכים.",
  price: "אין מחיר אחד: המחיר תלוי במחזור, ברווח, בציוד, במיקום ובחוזה, ובכל מודעה ב-Ownit מופיע המחיר המבוקש של המוכר.",
  handover:
    "\"מסירה\" היא מילה שמוכרים משתמשים בה כשהם מעבירים את העסק הקיים לבעלים חדשים, ובפועל מה שכלול בעסקה משתנה ממודעה למודעה, אז תמיד שואלים מה בדיוק עובר.",
  patisserie:
    "כן, כשבעלים של קונדיטוריה מפרסמים אותה ב-Ownit היא מופיעה בעמוד הזה, לצד המאפיות ובתי המאפה. קונדיטוריה שהיא גם בית קפה יכולה להופיע בעמוד בתי הקפה למכירה.",
  fee: "לא, ב-Ownit אין עמלת תיווך – הקונה והמוכר מדברים ישירות.",
};

const bakery: TypePage = {
  categories: ["bakery", "bourekas", "patisserie"],
  linkName: "מאפיות למכירה",
  // Both spellings up front (analyst 30.11.2026: "מאפייה למכירה" at 9, "מאפיה למכירה" fell to 25)
  title: "מאפייה / מאפיה למכירה – מאפיות ישירות מהבעלים",
  description:
    "מאפייה / מאפיה למכירה? מאפיות ובתי מאפה ישירות מהבעלים, בלי עמלת תיווך. ראו מחיר מבוקש, עיר ופרטים, ופנו למוכר דרך Ownit.",
  heading: "מאפיות למכירה – ישירות מהבעלים",
  intro:
    "מחפשים מאפייה (או מאפיה) למכירה? כאן מרוכזות מאפיות ובתי מאפה שבעלי העסק עצמם מפרסמים ב-Ownit. אתם רואים את המחיר המבוקש, העיר והפרטים, ופונים למוכר בלי מתווך באמצע ובלי עמלת תיווך.",
  // "קונדיטוריה למכירה" and "מאפייה למסירה" are searched too (researcher 23.12.2026)
  resultsHeading: () => "מאפיות, קונדיטוריות ובתי מאפה למכירה ולמסירה",
  afterResults: {
    text: "לא מצאתם מה שחיפשתם? אפשר לראות גם את כל עסקי המזון והמסעדות למכירה.",
    link: { label: "עסקי המזון והמסעדות למכירה", href: RESTAURANTS },
  },
  guide: [
    {
      heading: "איך קונים מאפייה ישירות מהבעלים?",
      paragraphs: [
        { text: BAKERY_ANSWERS.how },
        {
          text: "התהליך בדרך כלל נראה כך. קודם קוראים את המודעה ומסמנים מה חשוב לכם: אזור, גודל, שעות פעילות ותקציב. אחר כך שולחים פנייה ומבקשים פגישה. בפגישה הראשונה כדאי לראות את המאפייה בשעות עבודה, לא רק כשהיא סגורה. אם זה נראה מתאים, מבקשים מסמכים, בודקים אותם עם רואה חשבון ועורך דין, ורק אז מדברים על מחיר ותנאים.",
        },
      ],
    },
    { heading: "מה לבדוק לפני שקונים מאפייה?", paragraphs: [{ text: BAKERY_ANSWERS.check }] },
    {
      heading: "ציוד ותנורים",
      level: 3,
      paragraphs: [
        {
          text: "בקשו רשימה של מה שעובר בעסקה: תנורים, מערבלים, מקררים, משטחי עבודה ודלפקים. שאלו מתי הציוד נקנה, מתי עבר טיפול אחרון, ומה שייך לבעלים ומה מושכר או בליסינג. כדאי להביא איש מקצוע שיבדוק את התנורים לפני שסוגרים.",
        },
      ],
    },
    {
      heading: "מקום, שכירות וחוזה",
      level: 3,
      paragraphs: [
        {
          text: "אם המאפייה יושבת בנכס שכור, בקשו לראות את חוזה השכירות: כמה זמן נשאר, אם יש אופציה להארכה, ואם בעל הנכס צריך לאשר העברה לבעלים חדשים. שאלו גם על דמי מפתח, אם יש.",
        },
      ],
    },
    {
      heading: "רישיון עסק ואישורים",
      level: 3,
      paragraphs: [
        {
          text: "בקשו לראות את רישיון העסק ואת האישורים שיש למאפייה, ובדקו שהם בתוקף. לפני שסוגרים, בררו ברשות המקומית ועם עורך דין מה צריך כדי להמשיך להפעיל את העסק על שמכם. שאלו גם אם היו דוחות ביקורת או דרישות תיקון.",
        },
      ],
    },
    {
      heading: "עובדים ושעות עבודה",
      level: 3,
      paragraphs: [
        {
          text: "שאלו מה שעות העבודה בפועל, כולל שעות האפייה, מי האופה, אם הוא נשאר אחרי המכירה, ומה תנאי העסקה של הצוות. אם הבעלים הוא גם האופה הראשי, חשוב לדעת מראש אם הוא מוכן לחפוף ולהעביר מתכונים ושיטות עבודה, ולכמה זמן.",
        },
      ],
    },
    {
      heading: "לקוחות ומחזור",
      level: 3,
      paragraphs: [
        {
          text: "בקשו לראות מסמכים: דוחות רווח והפסד, דוחות מע\"מ ודפי בנק. בדקו מה מחזיק את העסק – לקוחות מזדמנים מהרחוב, הזמנות קבועות, או מכירה לבתי קפה וחנויות. הזמנות קבועות מלקוח אחד גדול זה יתרון, אבל גם סיכון אם הלקוח עוזב. רואה חשבון יעזור לכם להבין מה הרווח בפועל אחרי שכר, שכירות וחומרי גלם.",
        },
      ],
    },
    {
      heading: "כמה עולה מאפייה למכירה?",
      paragraphs: [
        { text: BAKERY_ANSWERS.price },
        {
          text: "המחיר המבוקש הוא נקודת פתיחה. מה שקובע בסוף הוא מה שהמסמכים מראים ומה ששני הצדדים מסכימים עליו. אם אתם רוצים כיוון ראשוני לגבי שווי של עסק, אפשר להיעזר במחשבון שווי עסק של Ownit – הוא נותן הערכה כללית בלבד ולא מחליף בדיקה של רואה חשבון.",
          link: { label: "מחשבון שווי עסק", href: "/calculator" },
        },
        {
          text: "מתלבטים אם לקנות או להקים? קראו כמה עולה לפתוח מאפייה ומתי עדיף לקנות מאפייה קיימת.",
          link: { label: "כמה עולה לפתוח מאפייה", href: "/guides/open-or-buy-bakery" },
        },
      ],
    },
    {
      heading: "מה ההבדל בין \"למכירה\" ל\"למסירה\"?",
      paragraphs: [
        { text: BAKERY_ANSWERS.handover },
        {
          text: "לפעמים מאפייה \"למסירה\" כוללת את כל הציוד, השם והלקוחות. לפעמים זה בעיקר המקום והציוד. לפני שמשווים מחירים בין מודעות, בקשו מכל מוכר רשימה כתובה של מה כלול.",
        },
      ],
    },
    {
      heading: "מוכרים מאפייה?",
      paragraphs: [
        {
          text: `אם יש לכם מאפייה ואתם שוקלים למכור, ב-Ownit מפרסמים את העסק ומדברים ישירות עם קונים, בלי עמלת תיווך. כדאי להכין מראש רשימת ציוד, חוזה שכירות, רישיון עסק ודוחות של השנים האחרונות – קונה רציני יבקש אותם. לפרסום מאפייה למכירה`,
          link: { label: "לפרסום מאפייה למכירה", href: PUBLISH.href },
        },
      ],
    },
  ],
  faq: [
    { question: "איך קונים מאפייה ישירות מהבעלים?", answer: BAKERY_ANSWERS.how },
    { question: "מה לבדוק לפני שקונים מאפייה?", answer: BAKERY_ANSWERS.check },
    { question: "כמה עולה מאפייה למכירה?", answer: BAKERY_ANSWERS.price },
    { question: "מה ההבדל בין מאפייה למכירה למאפייה למסירה?", answer: BAKERY_ANSWERS.handover },
    {
      question: "יש גם קונדיטוריות למכירה?",
      answer: BAKERY_ANSWERS.patisserie,
      link: { label: "בתי הקפה למכירה", href: "/businesses/type/cafe" },
    },
    { question: "יש עמלת תיווך ב-Ownit?", answer: BAKERY_ANSWERS.fee },
  ],
  faqHeading: "שאלות נפוצות על מאפיות למכירה",
  author: "נכתב על ידי נדב פיין, מייסד Ownit – מרקטפלייס לקנייה ומכירה של עסקים ישירות מהבעלים.",
  disclaimer: "המידע בדף הוא כללי ואינו ייעוץ משפטי, חשבונאי או פיננסי. לפני קניית עסק כדאי להתייעץ עם עורך דין ורואה חשבון.",
};

/** Noun forms of one kind of business, for a page in the pizzerias / cafés pattern. */
type Nouns = {
  categories: string[];
  plural: string; // "קיוסקים"
  thePlural: string; // "הקיוסקים"
  pluralF: boolean; // the plural's adjectives are feminine (חנויות … פעילות)
  one: string; // "קיוסק"
  theOne: string; // "הקיוסק"
  oneF: boolean;
};

/** A type page with the pizzerias / cafés page's wording, for another kind of business. */
function listPage(n: Nouns): TypePage {
  const g = (m: string, f: string) => (n.pluralF ? f : m);
  return {
    categories: n.categories,
    linkName: `${n.plural} למכירה`,
    title: `${n.plural} למכירה – ישירות מהבעלים`,
    description: `${n.plural} ${g("פעילים", "פעילות")} למכירה בכל הארץ, ישירות מהבעלים וללא עמלת תיווך. מחפשים ${n.one} למכירה? כאן תמצאו מודעות עם מיקום ומחיר מבוקש.`,
    heading: `${n.plural} למכירה – ישירות מהבעלים`,
    intro: `כאן ${g("מרוכזים", "מרוכזות")} ${n.thePlural} ${g("שמוצעים", "שמוצעות")} למכירה ב-Ownit. כל מודעה מתפרסמת על ידי בעל העסק, כך שאתם מדברים איתו ישירות, בלי מתווך באמצע ובלי עמלת תיווך. מחפשים ${n.one} למכירה באזור מסוים? אפשר לסנן לפי עיר או לפי טווח מחיר.`,
    resultsHeading: (count) => (count === 1 ? `${n.one} ${n.oneF ? "אחת" : "אחד"} למכירה` : `${count} ${n.plural} למכירה`),
    faq: faq({
      one: n.one,
      sellIt: `למכור ${n.oneF ? "אותה" : "אותו"}`,
      belongs: `${n.theOne} ${n.oneF ? "שייכת" : "שייך"}`,
    }),
  };
}

/** URL slug → its page. */
export const TYPE_PAGES: Record<string, TypePage> = {
  pizzeria: {
    categories: ["pizzeria"],
    linkName: "פיצריות למכירה",
    // Both spellings up front (analyst 30.11.2026: "פיצריה למכירה" 8.8 and "פיצה למכירה" 10.8 rank the restaurants page instead)
    title: "פיצרייה / פיצריה למכירה – פיצריות ישירות מהבעלים",
    description:
      "פיצריות פעילות למכירה בכל הארץ, ישירות מהבעלים וללא עמלת תיווך. מחפשים פיצרייה למכירה? כאן תמצאו מודעות עם מיקום ומחיר מבוקש.",
    heading: "פיצריות למכירה – ישירות מהבעלים",
    intro:
      "כאן מרוכזות הפיצריות שמוצעות למכירה ב-Ownit. כל מודעה מתפרסמת על ידי בעל העסק, כך שאתם מדברים איתו ישירות, בלי מתווך באמצע ובלי עמלת תיווך. מחפשים פיצריה / פיצרייה למכירה באזור מסוים? אפשר לסנן לפי עיר או לפי טווח מחיר.",
    resultsHeading: (n) => (n === 1 ? "פיצרייה אחת למכירה" : `${n} פיצריות למכירה`),
    faq: faq({ one: "פיצרייה", sellIt: "למכור אותה", belongs: "הפיצרייה שייכת" }),
  },
  cafe: {
    categories: ["cafe"],
    linkName: "בתי קפה למכירה",
    // Singular and plural (analyst 07.12.2026: "בית קפה למכירה" 20, "בתי קפה למכירה" 16)
    title: "בית קפה למכירה – בתי קפה ישירות מהבעלים",
    description:
      "בתי קפה פעילים למכירה בכל הארץ, ישירות מהבעלים וללא עמלת תיווך. מחפשים בית קפה למכירה? כאן תמצאו מודעות עם מיקום ומחיר מבוקש.",
    heading: "בתי קפה למכירה – ישירות מהבעלים",
    intro:
      "כאן מרוכזים בתי הקפה שמוצעים למכירה ב-Ownit. כל מודעה מתפרסמת על ידי בעל העסק, כך שאתם מדברים איתו ישירות, בלי מתווך באמצע ובלי עמלת תיווך. מחפשים בית קפה למכירה באזור מסוים? אפשר לסנן לפי עיר או לפי טווח מחיר.",
    resultsHeading: (n) => (n === 1 ? "בית קפה אחד למכירה" : `${n} בתי קפה למכירה`),
    faq: faq({ one: "בית קפה", sellIt: "למכור אותו", belongs: "בית הקפה שייך" }),
  },
  bakery,
  // Own title and meta (SEO audit 24.11.2026): the title starts with the exact "קיוסקים למכירה" (position 6, no clicks);
  // "פיצוציה" is what many searchers type. No "מינימרקט" here: that's the category page's term.
  kiosk: {
    ...listPage({ categories: ["kiosk"], plural: "קיוסקים", thePlural: "הקיוסקים", pluralF: false, one: "קיוסק", theOne: "הקיוסק", oneF: false }),
    title: "קיוסקים למכירה – פיצוציות ישירות מהבעלים, בלי תיווך",
    // Links to this page (category kiosk-minimarket, listings) say "פיצוציות למכירה" too: that query splits between the two pages (analyst 14.12.2026)
    linkName: "קיוסקים ופיצוציות למכירה",
    // "חנות נוחות / פיצוציה / קיוסק למכירה" (analyst 14.12.2026)
    guide: [
      {
        heading: "חנויות נוחות ופיצוציות למכירה",
        paragraphs: [
          { text: "קיוסק, פיצוציה וחנות נוחות הם שמות שונים לאותו סוג עסק: חנות קטנה עם שעות פתיחה ארוכות, שתייה, חטיפים ומוצרי יומיום. מחפשים קיוסק למכירה, פיצוציה או חנות נוחות למכירה? כולם מרוכזים בעמוד הזה." },
          { text: "לפני שקונים, כדאי לבקש דוחות מע״מ, לבדוק כמה זמן נשאר בחוזה השכירות והאם בעל הנכס מאשר העברה, ולברר מה כלול במחיר: מלאי, ציוד, מקררים והסכמים עם ספקים." },
        ],
      },
    ],
    // "חנות נוחות למכירה" lands here and on /businesses (analyst 07.12.2026)
    intro:
      "כאן מרוכזים הקיוסקים, הפיצוציות וחנויות הנוחות שמוצעים למכירה ב-Ownit. כל מודעה מתפרסמת על ידי בעל העסק, כך שאתם מדברים איתו ישירות, בלי מתווך באמצע ובלי עמלת תיווך. מחפשים קיוסק או חנות נוחות למכירה באזור מסוים? אפשר לסנן לפי עיר או לפי טווח מחיר.",
    description: "קיוסקים ופיצוציות למכירה בכל הארץ, ישירות מהבעלים ובלי עמלת תיווך. סננו לפי עיר ומחיר ושלחו פנייה ישירה לבעל העסק.",
    afterResults: {
      text: "מחפשים גם מכולת או סופר שכונתי? ראו מכולות וסופרים שכונתיים למכירה.",
      link: { label: "מכולות וסופרים שכונתיים למכירה", href: "/businesses/type/grocery" },
    },
  },
  grocery: listPage({
    categories: ["grocery", "neighborhood-supermarket"],
    plural: "מכולות וסופרים שכונתיים",
    thePlural: "המכולות והסופרים השכונתיים",
    pluralF: false,
    one: "מכולת",
    theOne: "המכולת",
    oneF: true,
  }),
  "beauty-institute": listPage({
    categories: ["beauty-institute"],
    plural: "מכוני יופי",
    thePlural: "מכוני היופי",
    pluralF: false,
    one: "מכון יופי",
    theOne: "מכון היופי",
    oneF: false,
  }),
  "toy-store": listPage({
    categories: ["toy-store"],
    plural: "חנויות צעצועים",
    thePlural: "חנויות הצעצועים",
    pluralF: true,
    one: "חנות צעצועים",
    theOne: "החנות",
    oneF: true,
  }),
  "electronics-store": listPage({
    categories: ["electronics-store"],
    plural: "חנויות אלקטרוניקה",
    thePlural: "חנויות האלקטרוניקה",
    pluralF: true,
    one: "חנות אלקטרוניקה",
    theOne: "החנות",
    oneF: true,
  }),
};

/** "/businesses/type/pizzeria" */
export const typePath = (slug: string) => `/businesses/type/${slug}`;

/** The type page's slug for a category ("bourekas" → "bakery"), or undefined. */
export const typeSlugFor = (categorySlug: string) =>
  Object.keys(TYPE_PAGES).find((slug) => TYPE_PAGES[slug].categories.includes(categorySlug));

/** The type page for a category, if it has one ("/businesses/type/cafe"), else undefined. */
/**
 * Live listings a type page needs before it's indexed, in the sitemap and linked: a page with its own
 * guide text (מאפיות, ~800 words) stands on one listing; the others need TYPE_PAGE_MIN_LISTINGS.
 */
export function typePageMinListings(slug: string): number {
  return TYPE_PAGES[slug]?.guide?.length ? 1 : TYPE_PAGE_MIN_LISTINGS;
}

export function typePathFor(categorySlug: string) {
  const slug = typeSlugFor(categorySlug);
  return slug ? typePath(slug) : undefined;
}
