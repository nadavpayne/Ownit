// First-pass filter for offensive words in text that's shown publicly (listing
// title, description, reason for sale). Every listing is still approved by an
// admin before it's published; this just stops the obvious cases at the form.
//
// Matching is whole-word, ignores niqqud and Hebrew final letters, and allows the
// Hebrew prefix letters (ו/ה/ב/ל/מ/ש/כ, up to two). Words with an innocent everyday
// meaning ("כוס" = cup, "זין" as in "כלי זין") are deliberately left out.

const HEBREW_PREFIXES = "[והבלמשכ]{0,2}"; // up to two, as in "והזונה"
// "מזונות" (food / alimony) and "מזונה" are everyday words, so no מ- prefix here
const PREFIXES_WITHOUT_MEM = "[והבלשכ]{0,2}";
const NO_MEM_PREFIX = new Set(["זונה", "זונות"]);

const HEBREW_WORDS = [
  "זונה",
  "זונות",
  "שרמוטה",
  "שרמוטות",
  "שרמוט",
  "כוסאמק",
  "כוסעמק",
  "כוסומו",
  "מניאק",
  "מניאקים",
  "מניאקית",
  "מזדיין",
  "מזדיינת",
  "תזדיין",
  "תזדייני",
  "יזדיין",
  "קוקסינל",
  "ערבוש",
  "ערבושים",
  "כושי",
  "כושים",
  "חרא",
  "חארות",
];

// Two-word Hebrew phrases (any whitespace between the words)
const HEBREW_PHRASES = [
  ["כוס", "אמק"],
  ["כוס", "אמא", "שלך"],
  ["כוס", "אחותך"],
  ["בן", "זונה"],
  ["בת", "זונה"],
  ["יא", "זין"],
];

const ENGLISH_WORDS = [
  "fuck",
  "fucking",
  "fucker",
  "motherfucker",
  "shit",
  "bullshit",
  "bitch",
  "cunt",
  "asshole",
  "whore",
  "slut",
  "nigger",
  "nigga",
  "faggot",
  "retard",
];

const FINAL_LETTERS: Record<string, string> = { ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" };

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[֑-ׇ]/g, "") // niqqud and cantillation marks
    .replace(/[ךםןףץ]/g, (c) => FINAL_LETTERS[c])
    .replace(/[״"׳'`*._-]/g, ""); // punctuation people use to split a word ("ש.ר.מ.ו.ט.ה")
}

const BOUNDARY_START = "(?<![\\p{L}\\p{N}])";
const BOUNDARY_END = "(?![\\p{L}\\p{N}])";

const PATTERN = new RegExp(
  [
    ...HEBREW_WORDS.map(
      (w) => `${BOUNDARY_START}${NO_MEM_PREFIX.has(w) ? PREFIXES_WITHOUT_MEM : HEBREW_PREFIXES}${normalize(w)}${BOUNDARY_END}`
    ),
    ...HEBREW_PHRASES.map((p) => `${BOUNDARY_START}${HEBREW_PREFIXES}${p.map(normalize).join("\\s+")}${BOUNDARY_END}`),
    ...ENGLISH_WORDS.map((w) => `${BOUNDARY_START}${w}${BOUNDARY_END}`),
  ].join("|"),
  "u"
);

export const OFFENSIVE_TEXT_ERROR = "הטקסט מכיל מילים פוגעניות. יש לנסח מחדש.";

export function containsOffensiveText(text: string | null | undefined): boolean {
  return !!text && PATTERN.test(normalize(text));
}
