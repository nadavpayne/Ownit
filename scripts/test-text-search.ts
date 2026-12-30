// Self-checks for the free-text search (lib/textSearch, lib/searchVocabulary).
//   npm run test:text-search

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { searchText, type SearchableListing } from "@/lib/textSearch";

const make = (title: string, category: string, group: string, city: string, description = "", listingNumber?: number): SearchableListing => ({
  title, category, group, city, description, listingNumber,
});
const FOOD = "מסעדנות";
const KIOSK = "קיוסק ומינימרקט";
const all = [
  make("פיצרייה פעילה באשדוד", "פיצריה", FOOD, "אשדוד", "", 1051),
  make("עסק משפחתי ותיק", "פיצריה", FOOD, "חיפה"),
  make("מסעדה חלבית", "מסעדה", FOOD, "נתניה", "פיצה, פסטה וסלטים. 5 דקות מתל אביב"),
  make("בית קפה מרשת מוכרת במרכז", "בית קפה", FOOD, "באר יעקב"),
  make("פיצוציה פעילה ורווחית", "קיוסק", KIOSK, "כפר סבא", "כבר 25 שנה במרכז העיר, ליד מסעדות ובתי קפה"),
  make("סופרמרקט שכונתי", "סופר שכונתי", KIOSK, "תל אביב-יפו"),
  make("למכירה–בר פעיל ורווחי", "בר", "מועדונים וברים", "תל אביב-יפו"),
  make("מספרת גברים", "מספרה", "טיפול ואסתטיקה", "ירושלים", "מספר עמדות עבודה"),
  make("מכבסה וניקוי יבש", "הזדמנות עסקית", "הזדמנויות עסקיות", "חולון", "הכנסות ממספר לקוחות, יש מרפסת"),
  make("חנות דגים", "הזדמנות עסקית", "הזדמנויות עסקיות", "רמת גן"),
];
const find = (query: string) => [...searchText(all, query, (l) => l).keys()].map((l) => l.title);
const [ashdod, haifa, dairy, cafe, kiosk, market, bar, barber, laundry, fish] = all.map((l) => l.title);

// The kind of business, in any wording
for (const q of ["פיצה", "פיצריה", "פיצרייה", "פיצריות", "הפיצריה", "pizza", "פיצרי", "פיזה", "פיצה למכירה", "עסק של פיצה"]) {
  assert.deepEqual(find(q), [ashdod, haifa], q);
}
for (const q of ["מסעדה", "מסעדות", "מסעדת", "מיסעדה"]) assert.deepEqual(find(q), [dairy], q);
for (const q of ["קפה", "בתי קפה", "בית קפה", "בית קפ", "קפיטריה"]) assert.deepEqual(find(q), [cafe], q);
assert.ok(find("בית ק").includes(cafe), "one letter of the next word doesn't empty the results");
for (const q of ["קיוסק", "קיוסקים", "חנות נוחות", "פיצוצייה"]) assert.deepEqual(find(q), [kiosk], q);
assert.deepEqual(find("פיצ"), [ashdod, haifa, kiosk], "while typing, everything it may become");
for (const q of ["סופר", "מינימרקט", "מכולת"]) assert.deepEqual(find(q), [market], q);
assert.deepEqual(find("בר"), [bar], "a short word isn't looked for inside other words");
assert.deepEqual(find("מספרה"), [barber], "מספר isn't מספרה");
assert.equal(find("אוכל").length, 4, "a wide word finds the whole field");
assert.deepEqual(find("חנות דגים"), [fish]);

// Close kinds find each other, the kind that was typed with the higher score
const shops = [make("חנות צמחים", "הזדמנות עסקית", "הזדמנויות עסקיות", "חיפה"), make("חנות פרחים", "הזדמנות עסקית", "הזדמנויות עסקיות", "חיפה"), ...all];
const ranked = (query: string) => [...searchText(shops, query, (l) => l)].sort((a, b) => b[1] - a[1]).map(([l]) => l.title);
for (const q of ["חנות פרחים", "פרחים", "חנויות פרחים", "פרח"]) assert.deepEqual(ranked(q), ["חנות פרחים", "חנות צמחים"], q);
for (const q of ["חנות צמחים", "צמחים", "חנויות צמחים", "משתלה"]) assert.deepEqual(ranked(q), ["חנות צמחים", "חנות פרחים"], q);

// Places
assert.deepEqual(find("פיצה חיפה"), [haifa]);
assert.deepEqual(find("פיצריה בחיפה"), [haifa]);
assert.deepEqual(find("פיצה בצפון"), [haifa]);
assert.deepEqual(find("תל אביב"), [market, bar], "a city named in a description isn't the listing's city");
assert.deepEqual(find("בר בת\"א"), [bar]);
assert.deepEqual(find("עסקים בכפר סבא"), [kiosk]);
assert.deepEqual(find("רמת גן"), [fish]);
assert.deepEqual(find("פיצה באילת"), []);

// Any other word, a listing number, and nothing at all
assert.deepEqual(find("מרפסת"), [laundry], "an unknown word is looked for in descriptions");
assert.deepEqual(find("פסטה"), [dairy]);
assert.deepEqual(find("#1051"), [ashdod]);
assert.deepEqual(find("קסדהגבכ"), []);
assert.equal(find("").length, all.length);
assert.equal(find("עסקים למכירה").length, all.length);

// Every category in the database finds its own listings
const seed = readFileSync("prisma/seed.ts", "utf8");
const categories = [...seed.matchAll(/\{ name: "(.+?)", slug: "[^"]+", group: "(.+?)" \}/g)];
assert.ok(categories.length > 80);
const one = (name: string, group: string) => make("מודעה", name, group, "חיפה");
for (const [, name, group] of categories) {
  assert.equal(searchText([one(name, group)], name, (l) => l).size, 1, `${name} doesn't find itself`);
}

console.log("text-search: ok");
