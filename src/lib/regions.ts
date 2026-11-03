// Regions for the location search. Cities are grouped by their official district
// (North + Haifa → צפון, Center + Tel Aviv + Jerusalem → מרכז, South → דרום).
// Keyed by city name, which must match the City table (seeded from prisma/seed.ts).

export const REGIONS = [
  {
    value: "NORTH",
    label: "צפון",
    cities: [
      "אור עקיבא", "בית שאן", "חדרה", "חיפה", "טבריה", "טירת כרמל", "יקנעם עילית",
      "כרמיאל", "מגדל העמק", "מעלות-תרשיחא", "נהריה", "נוף הגליל", "נצרת", "נשר",
      "עכו", "עפולה", "פרדס חנה", "צפת", "קריית אתא", "קריית ביאליק", "קריית ים",
      "קריית מוצקין", "קריית שמונה", "ראש פינה",
    ],
  },
  {
    value: "CENTER",
    label: "מרכז",
    cities: [
      "אור יהודה", "באר יעקב", "בית שמש", "ביתר עילית", "בני ברק", "בת ים", "גבעת שמואל", "גבעתיים",
      "הוד השרון", "הרצליה", "חולון", "יבנה", "יהוד-מונוסון", "יישובי נתב״ג", "ירושלים", "כפר יונה",
      "כפר סבא", "כפר קאסם", "לוד", "מודיעין עילית", "מודיעין-מכבים-רעות", "מעלה אדומים",
      "נס ציונה", "נתניה", "עמק חפר", "פתח תקווה", "קריית אונו", "ראש העין", "ראשון לציון",
      "רחובות", "רמלה", "רמת גן", "רמת השרון", "רעננה", "תל אביב-יפו",
    ],
  },
  {
    value: "SOUTH",
    label: "דרום",
    cities: [
      "אילת", "אשדוד", "אשקלון", "באר שבע", "דימונה", "נתיבות", "ערד", "קריית גת",
      "קריית מלאכי", "רהט", "שדרות",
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
