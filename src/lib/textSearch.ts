// The free-text search, shared by /businesses (lib/queries) and the home page's map (lib/mapMarkers).
// It knows what a word means and not only its letters: "פיצה" finds every pizzeria, "מסעדות" finds
// "מסעדה", "בחיפה" finds the listings in Haifa, and "פיזה" is read as "פיצה". Pure, no database:
// the words are in lib/searchVocabulary, the checks in scripts/test-text-search.ts.
import { REGIONS } from "@/lib/regions";
import { AREAS, CITY_NICKNAMES, KINDS, type SearchTerm } from "@/lib/searchVocabulary";

/** The parts of a listing the search reads. Only public text: it decides what a visitor's search finds. */
export type SearchableListing = {
  title: string;
  category: string;
  group: string;
  city: string;
  /** Public address, where there is one */
  address?: string;
  description?: string;
  listingNumber?: number;
};

const MAX_WORDS = 8;

/** Said about any listing, so they never narrow a search */
const FILLER = "עסק עסקים למכירה מכירה למסירה מסירה לקנות לקנייה קנייה מחפש מחפשת אני של את עם או ללא בלי תיווך מתיווך באזור אזור באיזור איזור";
/** Narrow a search only when nothing else was typed: "חנות יין" is about the wine */
const GENERIC = "חנות חנויות חברה חברת";

const FINALS: Record<string, string> = { ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" };

/** Splits text to words, with one spelling for each: no niqqud or quotes, regular final letters, single י and ו. */
function toWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[\u0591-\u05bd\u05bf-\u05c7\u200b-\u200f\u202a-\u202e\u2066-\u2069"'`׳״‘’“”]/g, "")
    .replace(/[ךםןףץ]/g, (c) => FINALS[c])
    .replace(/י{2,}/g, "י")
    .replace(/ו{2,}/g, "ו")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

/** The word, and its base with the ending off. Feminine bases are marked, so "מספר" isn't "מספרה". */
function forms(word: string): string[] {
  const out = [word];
  if (word.length >= 5 && word.endsWith("ימ")) out.push(word.slice(0, -2));
  if (word.length >= 5 && word.endsWith("ות")) out.push(`${word.slice(0, -2)}+`);
  else if (word.length >= 4 && /[הת]$/.test(word)) out.push(`${word.slice(0, -1)}+`);
  return out;
}

/** The word without ה, ב, ל, ו… in front ("בחיפה", "והפיצריה"). A two-letter rest only after the common ones: "כבר" isn't a bar. */
function withoutPrefix(word: string): string[] {
  const out: string[] = [];
  if (word.length >= 4 ? /^[והבלמשכ]/.test(word) : word.length === 3 && /^[והבל]/.test(word)) out.push(word.slice(1));
  if (word.length >= 5 && /^[וש][הבלמכ]/.test(word)) out.push(word.slice(2));
  return out;
}

type Word = { text: string; plain: string[]; prefixed: string[] };

// The same few thousand words come back in every search
const cache = new Map<string, Word>();
function toWord(text: string): Word {
  let word = cache.get(text);
  if (!word) {
    if (cache.size > 20_000) cache.clear();
    cache.set(text, (word = { text, plain: forms(text), prefixed: withoutPrefix(text).flatMap(forms) }));
  }
  return word;
}
const words = (text: string) => toWords(text).map(toWord);

/** True when `found` (from a listing or the search box) is the word `wanted`, in any form, perhaps after a prefix. */
function sameWord(found: Word, wanted: Word, prefixes = true): boolean {
  return wanted.plain.some((form) => found.plain.includes(form) || (prefixes && found.prefixed.includes(form)));
}

/** True when `phrase` starts at `text[at]`; only its first word may come after a prefix. */
function phraseAt(text: Word[], at: number, phrase: Word[], prefixes = true): boolean {
  return at + phrase.length <= text.length && phrase.every((word, i) => sameWord(text[at + i], word, prefixes && i === 0));
}
const hasPhrase = (text: Word[], phrase: Word[]) => text.some((_, at) => phraseAt(text, at, phrase));

type Term = { phrases: Word[][]; related: Word[][]; group?: string; cities?: readonly string[]; isRegion?: boolean };

/** Every word of the kinds these words belong to */
const relatedWords = (related: string[] = []) => KINDS.filter((kind) => related.some((r) => kind.words.includes(r))).flatMap((kind) => kind.words);
const toTerm = ({ words: list, related, ...rest }: SearchTerm): Term => ({
  ...rest,
  phrases: list.map(words),
  related: relatedWords(related).map(words),
});

const TERMS: Term[] = [
  ...KINDS.map(toTerm),
  ...AREAS.map((area) => ({ ...toTerm(area), isRegion: true })),
  ...REGIONS.map((r) => ({ ...toTerm({ words: [r.label, r.area], cities: r.cities }), isRegion: true })),
  ...REGIONS.flatMap((r) => r.cities).map((city) =>
    toTerm({ words: [city, ...city.split("-"), ...(CITY_NICKNAMES[city] ?? [])], cities: [city] })
  ),
];
const KNOWN_WORDS = [...new Set(TERMS.flatMap((t) => t.phrases.flat().map((w) => w.text)))];

const fillerWords = new Set(toWords(FILLER));
const genericWords = new Set(toWords(GENERIC));

/** One thing the search asks for: a kind of business or a place we know (`terms`), or just a word. */
type Part = { typed: Word[]; terms: Term[] };

/** The known terms starting at a word of the query, by the longest phrase: "בית קפה" before "בית". */
function termsAt(query: Word[], at: number): Part | null {
  for (const prefixes of [false, true]) {
    let length = 0;
    let terms: Term[] = [];
    for (const term of TERMS) {
      for (const phrase of term.phrases) {
        if (phrase.length < length || !phraseAt(query, at, phrase, prefixes)) continue;
        if (phrase.length > length) [length, terms] = [phrase.length, []];
        if (!terms.includes(term)) terms.push(term);
      }
    }
    if (length) return { typed: query.slice(at, at + length), terms };
  }
  return null;
}

/** Results follow the typing, so the end of the query may be the start of a known phrase: "פיצ", "חדר כו". */
function unfinishedTerm(query: Word[], at: number): Part | null {
  const rest = query.slice(at);
  const typed = rest.map((w) => w.text).join(" ");
  if (typed.length < 3) return null;
  const terms = TERMS.filter((t) => t.phrases.some((p) => p.map((w) => w.text).join(" ").startsWith(typed)));
  return terms.length ? { typed: rest, terms } : null;
}

function readQuery(query: Word[]): Part[] {
  const parts: Part[] = [];
  const generic: Part[] = [];
  for (let at = 0; at < query.length; ) {
    const word = query[at];
    const known = termsAt(query, at);
    const multiWord = query.length - at > 1 ? unfinishedTerm(query, at) : null;
    if (known && !(multiWord && multiWord.typed.length > known.typed.length)) {
      parts.push(known);
      at += known.typed.length;
    } else if (multiWord) {
      parts.push(multiWord);
      break;
    } else {
      if (genericWords.has(word.text)) generic.push({ typed: [word], terms: [] });
      else if (!fillerWords.has(word.text)) {
        parts.push((at === query.length - 1 && unfinishedTerm(query, at)) || { typed: [word], terms: [] });
      }
      at++;
    }
  }
  // "מרכז חיפה" is about the city, not the region
  const hasCity = parts.some((p) => p.terms.some((t) => t.cities && !t.isRegion));
  const wanted = hasCity ? parts.filter((p) => !p.terms.length || !p.terms.every((t) => t.isRegion)) : parts;
  return wanted.length ? wanted : generic;
}

type Fields = { listing: SearchableListing; name: Word[]; place: Word[]; group: Word[]; description: Word[] };

function toFields(listing: SearchableListing): Fields {
  return {
    listing,
    // Separate fields: a phrase must not run from the title into the category
    name: [...words(listing.title), toWord("|"), ...words(listing.category)],
    place: [...words(listing.city), toWord("|"), ...words(listing.address ?? "")],
    group: words(listing.group),
    description: words(listing.description ?? ""),
  };
}

/** A word we don't know: the word itself, or part of a longer one in the main fields. */
function wordScore(f: Fields, word: Word): number {
  if (/^\d{1,9}$/.test(word.text) && Number(word.text) === f.listing.listingNumber) return 3;
  const inWord = (w: Word) =>
    sameWord(w, word) || (word.text.length >= 4 ? w.text.includes(word.text) : word.text.length >= 2 && w.text.startsWith(word.text));
  if (f.name.some(inWord) || f.place.some(inWord)) return 3;
  if (f.group.some(inWord)) return 2;
  return f.description.some((w) => sameWord(w, word) || (word.text.length >= 3 && w.text.startsWith(word.text))) ? 1 : 0;
}

function termScore(f: Fields, term: Term): number {
  if (term.cities?.includes(f.listing.city)) return 3;
  // A region is only its cities: "במרכז העיר" in a title says nothing about the region
  if (term.isRegion) return 0;
  if (term.phrases.some((p) => hasPhrase(f.name, p) || hasPhrase(f.place, p))) return 3;
  if (term.group && term.group === f.listing.group) return 3;
  return term.related.some((p) => hasPhrase(f.name, p)) ? 2 : 0;
}

/** How well a listing fits one part of the search: 3 what it is or where, 2 a close kind or only its field's name, 1 only its description, 0 not at all. */
function partScore(f: Fields, part: Part, descriptions: boolean): number {
  if (!part.terms.length) return Math.min(...part.typed.map((w) => wordScore(f, w)));
  const score = Math.max(...part.terms.map((t) => termScore(f, t)));
  if (score || !descriptions) return score;
  return part.terms.some((t) => t.phrases.some((p) => hasPhrase(f.description, p))) ? 1 : 0;
}

function run<T>(items: { item: T; fields: Fields }[], parts: Part[], descriptions: boolean): Map<T, number> {
  const found = new Map<T, number>();
  for (const { item, fields } of items) {
    const scores = parts.map((p) => partScore(fields, p, descriptions));
    if (scores.every(Boolean)) found.set(item, scores.reduce((a, b) => a + b, 0));
  }
  return found;
}

/** Letters to add, drop, change or swap to get from one word to the other. */
function editDistance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/** The known word this one is a typo of, or null. */
function correctTypo(text: string): string | null {
  if (text.length < 4 || /\d/.test(text)) return null;
  let best: string | null = null;
  let bestDistance = text.length >= 7 ? 3 : 2;
  for (const known of KNOWN_WORDS) {
    if (known.length < 4 || Math.abs(known.length - text.length) >= bestDistance) continue;
    const distance = editDistance(text, known);
    if (distance < bestDistance) [best, bestDistance] = [known, distance];
  }
  return best;
}

/**
 * The items that fit everything in the query, with a score (higher fits better), in their given order.
 * A kind of business or a place we know is looked for in the title, category and city; descriptions, which
 * mention plenty of other things ("5 דקות מתל אביב", "ליד מסעדות"), count for it only when nothing else fits.
 */
export function searchText<T>(items: T[], query: string, toListing: (item: T) => SearchableListing): Map<T, number> {
  const typed = words(query).slice(0, MAX_WORDS);
  // The next word's first letter, still being typed: "בית ק"
  if (typed.length > 1 && /^\p{L}$/u.test(typed[typed.length - 1].text)) typed.pop();
  const all = items.map((item) => ({ item, fields: toFields(toListing(item)) }));
  let parts = readQuery(typed);
  if (!parts.length) return new Map(items.map((item) => [item, 0]));

  // A word nobody knows and no listing has is probably a typo
  const unknown = parts.filter((p) => !p.terms.length).flatMap((p) => p.typed);
  const fixes = new Map<Word, string>();
  for (const word of unknown) {
    if (all.some(({ fields }) => wordScore(fields, word))) continue;
    const fix = correctTypo(word.text);
    if (fix) fixes.set(word, fix);
  }
  if (fixes.size) parts = readQuery(typed.map((w) => toWord(fixes.get(w) ?? w.text)));

  const found = run(all, parts, false);
  return found.size ? found : run(all, parts, true);
}
