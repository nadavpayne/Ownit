// Text and rules of /businesses/area/sharon, the live listings of every Sharon city on one page (keyword
// research 30.12.2026: buyers search "עסקים למכירה בשרון", and most of its cities have too few listings for
// a page of their own). Live numbers come from the page. No UI.
import type { LandingContent } from "@/content/landing";
import { AREAS } from "@/lib/searchVocabulary";

export const SHARON_PATH = "/businesses/area/sharon";

/** The free-text search that finds the Sharon's cities (AREAS in lib/searchVocabulary): the page is that search, preset. */
export const SHARON_QUERY = "שרון";

/** City.name of every city in the area, the same list the search uses. */
export const SHARON_CITIES: readonly string[] = AREAS.find((a) => a.words.includes(SHARON_QUERY))?.cities ?? [];

/** Live listings the page needs before it's indexed and linked (the city pages' rule). */
export const SHARON_MIN_LISTINGS = 2;

export const SHARON_PAGE: {
  title: string;
  description: string;
  heading: string;
  introLead: string;
  resultsHeading: (count: number) => string;
  content: LandingContent;
} = {
  title: "עסקים למכירה בשרון – ללא תיווך",
  description:
    "עסקים למכירה ולמסירה באזור השרון: נתניה, הרצליה, כפר סבא, רעננה והסביבה. כל המודעות ישירות מהבעלים, בלי מתווך ובלי עמלת תיווך.",
  heading: "עסקים למכירה בשרון ללא תיווך",
  /** Before the live count and prices */
  introLead: "כל העסקים למכירה ולמסירה באזור השרון במקום אחד, ישירות מהבעלים ובלי עמלת תיווך.",
  resultsHeading: (count) => (count === 1 ? "עסק אחד למכירה ולמסירה בשרון" : `${count} עסקים למכירה ולמסירה בשרון`),
  content: {
    sections: [
      {
        title: "קניית עסק באזור השרון",
        paragraphs: [
          "העמוד הזה מרכז את העסקים שמוצעים בנתניה, בהרצליה, בכפר סבא, ברעננה, בהוד השרון, ברמת השרון, בכפר יונה ובעמק חפר. הערים קרובות זו לזו, ולכן מי שמחפש עסק באזור יכול להשוות בין כמה ערים ולא להסתפק באחת.",
          "כל עיר עובדת אחרת. **בנתניה** יש חוף ותיירות לצד שכונות מגורים גדולות. **בהרצליה** יש אזור תעסוקה גדול, ועסקים רבים נשענים על עובדי המשרדים בימי חול. **כפר סבא ורעננה** הן ערים של משפחות, עם רחוב מסחרי מרכזי ולקוחות שכונתיים קבועים.",
        ],
      },
      {
        title: "מה לבדוק לפני שקונים עסק בשרון",
        paragraphs: [
          "**מאיפה מגיעים הלקוחות:** תושבי השכונה, עובדי משרדים או מבקרים מבחוץ. בקרו בעסק בכמה שעות שונות, ביום חול ובסוף השבוע.",
          "**חוזה השכירות:** כמה זמן נשאר בחוזה, אם יש אופציה להארכה ואם בעל הנכס מאשר העברה לשוכר חדש.",
          "**המספרים:** בקשו דוחות מע״מ ודוח רווח והפסד של השנה האחרונה, והשוו אותם למה שמופיע במודעה. הרשימה המלאה נמצאת במדריך [קניית עסק קיים](/guides/buying-an-existing-business).",
        ],
        link: { before: "מחפשים גם מחוץ לשרון?", label: "עסקים למכירה במרכז", href: "/guides/businesses-for-sale-center" },
      },
    ],
    faq: [
      {
        question: "אילו ערים כלולות בעסקים למכירה בשרון?",
        answer: "נתניה, הרצליה, כפר סבא, רעננה, הוד השרון, רמת השרון, כפר יונה ועמק חפר. בכל רגע מופיעות המודעות הפעילות מהערים האלה.",
      },
      {
        question: "האם משלמים עמלת תיווך על קניית עסק בשרון דרך Ownit?",
        answer: "לא. הקונים לא משלמים על החיפוש או על הפנייה, ואין עמלה על המכירה.",
      },
      {
        question: "איך פונים לבעל עסק למכירה באזור השרון?",
        answer: "נכנסים למודעה ומשאירים פרטים. צוות Ownit בודק את הפנייה ומעביר אותה לבעל העסק, ומשם ממשיכים ישירות מולו.",
      },
    ],
  },
};
