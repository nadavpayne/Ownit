// SEO-friendly listing URLs: /businesses/{category}-{city}-{id}, e.g.
// /businesses/warehouses-petah-tikva-cmvdo4zeu000008l5vd3jqsjh.
// The id stays last, so the page still looks listings up by id and old
// /businesses/{id} links keep working (they redirect to the canonical path).

/** English slug per City.name. Must cover every row of the City table (seeded from prisma/seed.ts). */
export const CITY_SLUGS: Record<string, string> = {
  "אור יהודה": "or-yehuda",
  "אור עקיבא": "or-akiva",
  "אילת": "eilat",
  "אשדוד": "ashdod",
  "אשקלון": "ashkelon",
  "באר יעקב": "beer-yaakov",
  "באר שבע": "beer-sheva",
  "בית שאן": "beit-shean",
  "בית שמש": "beit-shemesh",
  "ביתר עילית": "beitar-illit",
  "בני ברק": "bnei-brak",
  "בת ים": "bat-yam",
  "גבעת שמואל": "givat-shmuel",
  "גבעתיים": "givatayim",
  "דימונה": "dimona",
  "הוד השרון": "hod-hasharon",
  "הרצליה": "herzliya",
  "חדרה": "hadera",
  "חולון": "holon",
  "חיפה": "haifa",
  "טבריה": "tiberias",
  "טירת כרמל": "tirat-carmel",
  "יבנה": "yavne",
  "יהוד-מונוסון": "yehud-monosson",
  "יישובי נתב״ג": "natbag-area",
  "אורנית": "oranit",
  "אלפי מנשה": "alfei-menashe",
  "אלקנה": "elkana",
  "אפרת": "efrat",
  "אריאל": "ariel",
  "בית אל": "beit-el",
  "בית אריה-עופרים": "beit-aryeh-ofarim",
  "גבעת זאב": "givat-zeev",
  "הר אדר": "har-adar",
  "יישובי בנימין": "binyamin-area",
  "יישובי גוש עציון": "gush-etzion-area",
  "יישובי שומרון": "shomron-area",
  "קדומים": "kedumim",
  "קרני שומרון": "karnei-shomron",
  "יישובי בקעת הירדן": "jordan-valley-area",
  "יישובי הר חברון": "har-hevron-area",
  "מעלה אפרים": "maale-efraim",
  "עמנואל": "emmanuel",
  "קריית ארבע": "kiryat-arba",
  "יקנעם עילית": "yokneam-illit",
  "ירושלים": "jerusalem",
  "כפר יונה": "kfar-yona",
  "כפר סבא": "kfar-saba",
  "כפר קאסם": "kafr-qasim",
  "כרמיאל": "karmiel",
  "לוד": "lod",
  "מגדל העמק": "migdal-haemek",
  "מודיעין עילית": "modiin-illit",
  "מודיעין-מכבים-רעות": "modiin",
  "מבשרת ציון": "mevaseret-zion",
  "מעלה אדומים": "maale-adumim",
  "מעלות-תרשיחא": "maalot-tarshiha",
  "נהריה": "nahariya",
  "נוף הגליל": "nof-hagalil",
  "נס ציונה": "ness-ziona",
  "נצרת": "nazareth",
  "נשר": "nesher",
  "נתיבות": "netivot",
  "נתניה": "netanya",
  "עכו": "akko",
  "עמק חפר": "emek-hefer",
  "עפולה": "afula",
  "ערד": "arad",
  "פרדס חנה": "pardes-hanna",
  "חריש": "harish",
  "פתח תקווה": "petah-tikva",
  "צפת": "safed",
  "קריית אונו": "kiryat-ono",
  "קריית אתא": "kiryat-ata",
  "קריית ביאליק": "kiryat-bialik",
  "קריית גת": "kiryat-gat",
  "קריית ים": "kiryat-yam",
  "קריית מוצקין": "kiryat-motzkin",
  "קריית מלאכי": "kiryat-malakhi",
  "קריית שמונה": "kiryat-shmona",
  "ראש העין": "rosh-haayin",
  "ראש פינה": "rosh-pina",
  "ראשון לציון": "rishon-lezion",
  "רהט": "rahat",
  "רחובות": "rehovot",
  "רמלה": "ramla",
  "רמת גן": "ramat-gan",
  "רמת השרון": "ramat-hasharon",
  "רעננה": "raanana",
  "שדרות": "sderot",
  "תל אביב-יפו": "tel-aviv",
};

/** What a listing needs for its URL: Category.slug is already English in the DB. */
export type ListingPathData = {
  id: string;
  listingNumber: number;
  category: { slug: string };
  city: { name: string };
};

/** "warehouses-petah-tikva-1047": the last path segment of a listing URL, ending in the listing number. */
export function listingSegment(listing: ListingPathData): string {
  const category = /^[a-z0-9-]+$/.test(listing.category.slug) ? listing.category.slug : "business";
  const city = CITY_SLUGS[listing.city.name];
  return [category, city, listing.listingNumber].filter(Boolean).join("-");
}

/** City.name for a city URL slug ("tel-aviv" → "תל אביב-יפו"), or undefined. */
export function cityNameFromSlug(slug: string): string | undefined {
  return Object.keys(CITY_SLUGS).find((name) => CITY_SLUGS[name] === slug);
}

/**
 * Clean browse URL for a category group and/or city (by their English slugs):
 * /businesses/category/{group}, /businesses/city/{city}, /businesses/category/{group}/{city}.
 * The fixed "category" / "city" segment can't collide with a listing URL, which always ends in an id.
 * Use for every link to a category or city page.
 */
export function browsePath({ category, city }: { category?: string; city?: string }): string {
  if (category && city) return `/businesses/category/${category}/${city}`;
  if (category) return `/businesses/category/${category}`;
  if (city) return `/businesses/city/${city}`;
  return "/businesses";
}

/** The city page for a City.name ("נתניה" → "/businesses/city/netanya"), or undefined when the city has no slug. */
export function cityPath(cityName: string): string | undefined {
  const city = CITY_SLUGS[cityName];
  return city ? browsePath({ city }) : undefined;
}

/** Site-relative listing path, e.g. "/businesses/kiosk-ramat-gan-1047". Use for every internal link. */
export function getListingPath(listing: ListingPathData): string {
  return `/businesses/${listingSegment(listing)}`;
}

/**
 * Which listing a URL segment names, from what follows its last hyphen: a listing number
 * ("kiosk-ramat-gan-1047"), or the cuid of links made before URLs used the number.
 */
export function listingWhereFromParam(param: string): { listingNumber: number } | { id: string } {
  const key = decodeURIComponent(param).split("-").pop() ?? "";
  return /^\d{1,9}$/.test(key) ? { listingNumber: Number(key) } : { id: key };
}
