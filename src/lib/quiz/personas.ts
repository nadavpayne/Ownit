// The quiz result "type". The persona whose categories collected the most points wins;
// on a tie, the one listed first.

export type Persona = { id: string; name: string; emoji: string; blurb: string; categories: readonly string[] };

export const PERSONAS: readonly Persona[] = [
  {
    id: "night-animal",
    name: "חיית לילה",
    emoji: "🌙",
    blurb: "אתם עפים על אנרגיה, מוזיקה ואנשים, והשעות הכי טובות שלכם מתחילות כשכולם יוצאים. עסק שחי בערב ובלילה יגרום לכם לקום בבוקר (טוב, בצהריים) עם חיוך.",
    categories: ["bar", "club", "shawarma", "pizzeria"],
  },
  {
    id: "silent-investor",
    name: "המשקיע השקט",
    emoji: "📈",
    blurb: "אתם לא צריכים להיות על הבמה. אתם רוצים עסק שעובד, מכניס ומתנהל בלי שתעמדו בו כל היום. נכס יציב, צוות טוב, והטלפון מספיק לכם כדי לנהל.",
    categories: ["warehouses", "offices", "chain-branch", "shipping-delivery-company"],
  },
  {
    id: "north-escape",
    name: "בורח לצפון",
    emoji: "🌲",
    blurb: "ריח של עצים, שקט ואורחים שבאים להתנתק. אתם רוצים עסק שמשלב סגנון חיים עם הכנסה, ולא עוד יום במשרד ממוזג.",
    categories: ["cabin-rental", "camping-site", "tour-company", "guesthouse"],
  },
  {
    id: "digital-star",
    name: "הכוכב הדיגיטלי",
    emoji: "🚀",
    blurb: "לפטופ, וויי-פיי ורעיון טוב, וזה כל מה שאתם צריכים. אתם חושבים בקהלים, בצפיות ובהמרות, והעסק שלכם יכול לעבוד מכל מקום בעולם.",
    categories: ["youtube-page", "tiktok-page", "instagram-page", "online-store", "saas-platform"],
  },
  {
    id: "neighborhood-king",
    name: "מלך השכונה",
    emoji: "👑",
    blurb: "כולם מכירים אתכם בשם, ואתם יודעים מי לוקח את הקפה בלי סוכר. עסק שכונתי עם לקוחות קבועים זה המגרש הביתי שלכם.",
    categories: ["kiosk", "grocery", "cafe", "bakery"],
  },
  {
    id: "body-wizard",
    name: "קוסם הגוף",
    emoji: "💪",
    blurb: "בריאות, כושר ומראה הם לא תחביב בשבילכם, הם אורח חיים. עסק שגורם לאנשים להרגיש טוב יותר עם עצמם הוא בדיוק המקום שלכם.",
    categories: ["training-studio", "pilates-studio", "beauty-institute", "laser-clinic"],
  },
  {
    id: "golden-hands",
    name: "ידי זהב",
    emoji: "🛠️",
    blurb: "אתם מבינים איך דברים עובדים ואוהבים לראות תוצאה אמיתית מול העיניים. עסק מקצועי ומעשי, עם ביקוש שלא נגמר, מחכה רק לכם.",
    categories: ["garage", "renovation-business", "manufacturing-plant", "electrician"],
  },
  {
    id: "community-heart",
    name: "הלב של הקהילה",
    emoji: "❤️",
    blurb: "אנשים סומכים עליכם עם הדברים הכי חשובים להם: הילדים, הכלב, ההחלטות הגדולות. עסק שבנוי על אמון ועל קשר אישי הוא הייעוד שלכם.",
    categories: ["kindergarten", "kids-classes", "dog-boarding", "business-consultant"],
  },
];
