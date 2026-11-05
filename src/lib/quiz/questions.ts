// The business-match quiz (/quiz). The fit questions give points to category
// slugs (Category.slug in the DB): the first slug of an answer gets PRIMARY_POINTS,
// the rest SECONDARY_POINTS. Every question is about the business itself, and each
// answer leads only to businesses that really share that trait.
// Budget, region and timeframe don't score: they filter listings and rate the lead.

import { BUDGET_OPTIONS, TIMEFRAME_OPTIONS } from "@/lib/leads";
import { REGIONS } from "@/lib/regions";

export const PRIMARY_POINTS = 2;
export const SECONDARY_POINTS = 1;

/** An answer's own weight replaces its question's, for an answer that says less than the others. */
export type QuizAnswer = { id: string; label: string; weight?: number; categories: readonly string[] };
/** `weight` multiplies the points of the answer picked (default 1): experience and customers say the most. */
export type QuizQuestion = { id: string; title: string; weight?: number; answers: readonly QuizAnswer[] };

export const PERSONALITY_QUESTIONS: readonly QuizQuestion[] = [
  {
    id: "work",
    title: "איזו עבודה הכי מתאימה לכם בעסק?",
    answers: [
      { id: "service", label: "שירות ומגע עם לקוחות כל היום", categories: ["kiosk", "cafe", "hair-salon", "beauty-institute", "clothing-store"] },
      { id: "operations", label: "ניהול צוות ותפעול", categories: ["cleaning-company", "restaurant", "shipping-delivery-company", "manufacturing-plant", "catering"] },
      { id: "craft", label: "עבודה מקצועית בידיים", categories: ["garage", "bakery", "renovation-business", "electrician", "patisserie"] },
      { id: "online", label: "שיווק ומכירות אונליין", categories: ["online-store", "dropshipping", "digital-agency", "ad-agency", "instagram-page"] },
      { id: "asset", label: "נכס שמכניס ומנוהל ברקע", categories: ["warehouses", "offices", "cabin-rental", "guesthouse", "chain-branch"] },
    ],
  },
  {
    id: "hours",
    title: "כמה שעות בשבוע תהיו בעסק?",
    answers: [
      { id: "full", label: "50 ומעלה, אני בפנים עד הסוף", categories: ["restaurant", "cafe", "kiosk", "pizzeria", "bar"] },
      { id: "regular", label: "30–40, שעות קבועות", categories: ["grocery", "hair-salon", "private-clinic", "pilates-studio", "kindergarten"] },
      { id: "manager", label: "10–20, מנהל עם צוות", categories: ["cleaning-company", "chain-branch", "shipping-delivery-company", "car-inspection", "gym"] },
      { id: "minimal", label: "כמה שעות, בעיקר פיקוח", categories: ["warehouses", "offices", "cabin-rental", "online-store", "content-site"] },
    ],
  },
  {
    id: "when",
    title: "באילו שעות נוח לכם לעבוד?",
    answers: [
      { id: "mornings", label: "בוקר וצהריים", categories: ["bakery", "cafe", "grocery", "kindergarten", "private-clinic"] },
      { id: "nights", label: "ערב ולילה", categories: ["bar", "club", "pizzeria", "shawarma", "restaurant"] },
      { id: "office", label: "שעות משרד רגילות", categories: ["offices", "accountant", "insurance-agent", "digital-agency", "car-inspection"] },
      { id: "flexible", label: "גמיש, מתי שבא לי", categories: ["online-store", "youtube-page", "cabin-rental", "dropshipping", "online-courses"] },
    ],
  },
  {
    id: "background",
    title: "באיזה תחום יש לכם ניסיון או חיבור?",
    weight: 3,
    answers: [
      { id: "food", label: "אוכל ומסעדנות", categories: ["restaurant", "cafe", "catering", "pizzeria", "bakery"] },
      { id: "retail", label: "קמעונאות ומכירות", categories: ["kiosk", "clothing-store", "grocery", "electronics-store", "supplements-store"] },
      { id: "wellness", label: "בריאות, יופי וכושר", categories: ["training-studio", "pilates-studio", "beauty-institute", "laser-clinic", "private-clinic"] },
      { id: "tech", label: "טכנולוגיה ודיגיטל", categories: ["saas-platform", "mobile-app", "online-store", "digital-agency", "youtube-page"] },
      { id: "technical", label: "טכני: רכב, בנייה, חשמל", categories: ["garage", "car-inspection", "renovation-business", "electrician", "manufacturing-plant"] },
      { id: "care", label: "ילדים, חינוך או בעלי חיים", categories: ["kindergarten", "daycare", "kids-classes", "dog-boarding", "pet-store"] },
      { id: "none", label: "אין לי ניסיון ספציפי", weight: 1, categories: ["chain-branch", "restaurant-franchise", "kiosk", "warehouses", "clothing-franchise"] },
    ],
  },
  {
    id: "customers",
    title: "עם איזה לקוחות אתם רוצים לעבוד?",
    weight: 2,
    answers: [
      { id: "local", label: "לקוחות קבועים מהשכונה", categories: ["kiosk", "grocery", "hair-salon", "pilates-studio", "bakery"] },
      { id: "b2b", label: "עסקים וחברות", categories: ["cleaning-company", "warehouses", "offices", "shipping-delivery-company", "digital-agency"] },
      { id: "tourists", label: "תיירים ונופשים", categories: ["cabin-rental", "guesthouse", "tour-company", "camping-site"] },
      { id: "nightlife", label: "קהל צעיר שיוצא לבלות", categories: ["bar", "club", "shawarma", "pizzeria"] },
      { id: "families", label: "משפחות והורים", categories: ["kindergarten", "kids-classes", "toy-store", "daycare"] },
      { id: "online", label: "קונים אונליין מכל הארץ", categories: ["online-store", "dropshipping", "online-courses", "content-site"] },
    ],
  },
  {
    id: "risk",
    title: "כמה סיכון אתם מוכנים לקחת?",
    answers: [
      { id: "low", label: "מינימלי: עסק ותיק עם הכנסה יציבה", categories: ["grocery", "neighborhood-supermarket", "kiosk", "car-inspection", "warehouses"] },
      { id: "franchise", label: "שיטה מוכחת של רשת", categories: ["chain-branch", "restaurant-franchise", "clothing-franchise"] },
      { id: "medium", label: "בינוני: עסק טוב עם מקום לצמוח", categories: ["cafe", "pilates-studio", "cleaning-company", "beauty-institute"] },
      { id: "high", label: "גבוה, בשביל פוטנציאל גדול", categories: ["saas-platform", "mobile-app", "club", "online-store"] },
    ],
  },
];

/** The filter questions, with the same values as the lead form and the location search. */
export const BUDGET_QUESTION = { id: "budget", title: "מה התקציב שלכם?", options: BUDGET_OPTIONS };
export const REGION_QUESTION = {
  id: "region",
  title: "באיזה אזור?",
  options: [...REGIONS.map((r) => ({ value: r.value, label: r.label })), { value: "ANY", label: "לא משנה לי" }],
};
export const TIMEFRAME_QUESTION = { id: "timeframe", title: "מתי אתם רוצים להתחיל?", options: TIMEFRAME_OPTIONS };
