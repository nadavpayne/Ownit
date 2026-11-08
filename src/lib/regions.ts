// Regions for the location search. Cities are grouped by their official district
// (North + Haifa → צפון, Center + Tel Aviv + Jerusalem → מרכז, South → דרום, Judea and Samaria → יהודה ושומרון).
// `area` is the region as a phrase ("אזור הצפון"), for chips and the picker.
// Keyed by city name, which must match the City table (seeded from prisma/seed.ts).

export const REGIONS = [
  {
    value: "NORTH",
    label: "צפון",
    area: "אזור הצפון",
    cities: [
      "אור עקיבא", "בית שאן", "חדרה", "חיפה", "טבריה", "טירת כרמל", "יקנעם עילית",
      "כרמיאל", "מגדל העמק", "מעלות-תרשיחא", "נהריה", "נוף הגליל", "נצרת", "נשר",
      "עכו", "עפולה", "פרדס חנה", "חריש", "צפת", "קריית אתא", "קריית ביאליק", "קריית ים",
      "קריית מוצקין", "קריית שמונה", "ראש פינה",
    ],
  },
  {
    value: "CENTER",
    label: "מרכז",
    area: "אזור המרכז",
    cities: [
      "אור יהודה", "באר יעקב", "בית שמש", "בני ברק", "בת ים", "גבעת שמואל", "גבעתיים",
      "הוד השרון", "הרצליה", "חולון", "יבנה", "יהוד-מונוסון", "יישובי נתב״ג", "ירושלים", "כפר יונה",
      "כפר סבא", "כפר קאסם", "לוד", "מבשרת ציון", "מודיעין-מכבים-רעות",
      "נס ציונה", "נתניה", "עמק חפר", "פתח תקווה", "קריית אונו", "ראש העין", "ראשון לציון",
      "רחובות", "רמלה", "רמת גן", "רמת השרון", "רעננה", "תל אביב-יפו",
    ],
  },
  {
    value: "SOUTH",
    label: "דרום",
    area: "אזור הדרום",
    cities: [
      "אילת", "אשדוד", "אשקלון", "באר שבע", "דימונה", "נתיבות", "ערד", "קריית גת",
      "קריית מלאכי", "רהט", "שדרות",
    ],
  },
  {
    value: "JUDEA_SAMARIA",
    label: "יהודה ושומרון",
    area: "יהודה ושומרון",
    // "יישובי …" rows cover the smaller settlements of each regional council
    cities: [
      "אורנית", "אלפי מנשה", "אלקנה", "אפרת", "אריאל", "בית אל", "בית אריה-עופרים", "ביתר עילית", "גבעת זאב", "הר אדר", "יישובי בנימין", "יישובי בקעת הירדן", "יישובי גוש עציון", "יישובי הר חברון", "יישובי שומרון", "מודיעין עילית", "מעלה אדומים", "מעלה אפרים", "עמנואל", "קדומים", "קריית ארבע", "קרני שומרון",
    ],
  },
] as const;

export type RegionValue = (typeof REGIONS)[number]["value"];

export function isRegionValue(value: string | undefined): value is RegionValue {
  return REGIONS.some((region) => region.value === value);
}

export function getRegionCities(region: RegionValue): readonly string[] {
  return REGIONS.find((r) => r.value === region)?.cities ?? [];
}
