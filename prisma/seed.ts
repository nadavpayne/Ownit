import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const CATEGORY_GROUPS: { name: string; slug: string }[] = [
  { name: "זכיינות", slug: "franchise" },
  { name: "אטרקציות ופנאי", slug: "attractions-leisure" },
  { name: "דיגיטל ותוכנה", slug: "digital-software" },
  { name: "הסעות ותחבורה", slug: "transport" },
  { name: "מועדונים וברים", slug: "clubs-bars" },
  { name: "מסעדנות", slug: "restaurants" },
  { name: "משלוחים והובלות", slug: "delivery-moving" },
  { name: "ניקיון ותחזוקה", slug: "cleaning-maintenance" },
  { name: "קיוסק ומינימרקט", slug: "kiosk-minimarket" },
  { name: "טיפול ואסתטיקה", slug: "beauty-aesthetics" },
  { name: "חנויות בגדים", slug: "clothing-stores" },
  { name: "קליניקה ורפואה", slug: "clinic-medical" },
  { name: "הזדמנויות עסקיות", slug: "business-opportunities" },
  { name: "מפעלים", slug: "factories" },
  { name: "כושר/ספורט", slug: "fitness-sports" },
  { name: "לוגיסטיקה", slug: "logistics" },
  { name: "משרדים", slug: "offices" },
];

// Maps every category from the spec's dropdown list to the closest-fitting group above.
// The three items marked (*) don't appear in the spec's dropdown list; they're added so
// "מפעלים", "משלוחים והובלות" and "קליניקה ורפואה" have at least one selectable category,
// since all 15 groups are meant to be clickable from the homepage carousel.
const CATEGORIES: { name: string; slug: string; group: string }[] = [
  { name: "מכולת", slug: "grocery", group: "קיוסק ומינימרקט" },
  { name: "סופר שכונתי", slug: "neighborhood-supermarket", group: "קיוסק ומינימרקט" },
  { name: "קיוסק", slug: "kiosk", group: "קיוסק ומינימרקט" },
  { name: "דוכן נייד", slug: "mobile-stand", group: "קיוסק ומינימרקט" },

  { name: "חנות בגדים", slug: "clothing-store", group: "חנויות בגדים" },
  { name: "חנות נעליים", slug: "shoe-store", group: "חנויות בגדים" },

  { name: "בית קפה", slug: "cafe", group: "מסעדנות" },
  { name: "מסעדה", slug: "restaurant", group: "מסעדנות" },
  { name: "פיצריה", slug: "pizzeria", group: "מסעדנות" },
  { name: "דוכן פלאפל", slug: "falafel-stand", group: "מסעדנות" },
  { name: "שווארמה", slug: "shawarma", group: "מסעדנות" },
  { name: "שירות קייטרינג", slug: "catering", group: "מסעדנות" },
  { name: "קונדיטוריה", slug: "patisserie", group: "מסעדנות" },
  { name: "מאפייה", slug: "bakery", group: "מסעדנות" },
  { name: "בורקס", slug: "bourekas", group: "מסעדנות" },

  { name: "בר", slug: "bar", group: "מועדונים וברים" },
  { name: "מועדון", slug: "club", group: "מועדונים וברים" },

  { name: "חנות אינטרנטית", slug: "online-store", group: "דיגיטל ותוכנה" },
  { name: "דרופשיפינג", slug: "dropshipping", group: "דיגיטל ותוכנה" },
  { name: "סוכנות דיגיטל", slug: "digital-agency", group: "דיגיטל ותוכנה" },
  { name: "סוכנות פרסום", slug: "ad-agency", group: "דיגיטל ותוכנה" },
  { name: "קורסים אונליין", slug: "online-courses", group: "דיגיטל ותוכנה" },
  { name: "בלוג", slug: "blog", group: "דיגיטל ותוכנה" },
  { name: "אתר תוכן", slug: "content-site", group: "דיגיטל ותוכנה" },
  { name: "עמוד אינסטגרם עם קהל פעיל", slug: "instagram-page", group: "דיגיטל ותוכנה" },
  { name: "עמוד טיקטוק", slug: "tiktok-page", group: "דיגיטל ותוכנה" },
  { name: "עמוד יוטיוב", slug: "youtube-page", group: "דיגיטל ותוכנה" },
  { name: "אפליקציה", slug: "mobile-app", group: "דיגיטל ותוכנה" },
  { name: "פלטפורמת SaaS", slug: "saas-platform", group: "דיגיטל ותוכנה" },
  { name: "מוצר תוכנה ללא הכנסות", slug: "pre-revenue-software", group: "דיגיטל ותוכנה" },

  { name: "מספרה", slug: "hair-salon", group: "טיפול ואסתטיקה" },
  { name: "מכון יופי", slug: "beauty-institute", group: "טיפול ואסתטיקה" },
  { name: "קליניקת לייזר", slug: "laser-clinic", group: "טיפול ואסתטיקה" },
  { name: "סטודיו לאיפור", slug: "makeup-studio", group: "טיפול ואסתטיקה" },
  { name: "סטודיו לעיצוב גבות", slug: "eyebrow-studio", group: "טיפול ואסתטיקה" },
  { name: "סטודיו לציפורניים", slug: "nail-studio", group: "טיפול ואסתטיקה" },

  { name: "מוסך", slug: "garage", group: "הסעות ותחבורה" },
  { name: "מכון בדיקה לרכב", slug: "car-inspection", group: "הסעות ותחבורה" },

  { name: "חברת ניקיון", slug: "cleaning-company", group: "ניקיון ותחזוקה" },
  { name: "שירותי הדברה", slug: "pest-control", group: "ניקיון ותחזוקה" },
  { name: "עסק לשיפוצים", slug: "renovation-business", group: "ניקיון ותחזוקה" },
  { name: "אינסטלטור", slug: "plumber", group: "ניקיון ותחזוקה" },
  { name: "חשמלאי", slug: "electrician", group: "ניקיון ותחזוקה" },
  { name: "חברת אחזקה", slug: "maintenance-company", group: "ניקיון ותחזוקה" },

  { name: "סטודיו ליוגה", slug: "yoga-studio", group: "כושר/ספורט" },
  { name: "סטודיו לפילאטיס", slug: "pilates-studio", group: "כושר/ספורט" },
  { name: "חדר כושר", slug: "gym", group: "כושר/ספורט" },
  { name: "סטודיו אימונים", slug: "training-studio", group: "כושר/ספורט" },
  { name: "מאמן כושר אישי", slug: "personal-trainer", group: "כושר/ספורט" },
  { name: "עסק לציוד כושר", slug: "fitness-equipment", group: "כושר/ספורט" },
  { name: "חנות תוספי תזונה", slug: "supplements-store", group: "כושר/ספורט" },

  { name: "צימר", slug: "cabin-rental", group: "אטרקציות ופנאי" },
  { name: "בית הארחה", slug: "guesthouse", group: "אטרקציות ופנאי" },
  { name: "חברת טיולים", slug: "tour-company", group: "אטרקציות ופנאי" },
  { name: "סוכן נסיעות", slug: "travel-agent", group: "אטרקציות ופנאי" },
  { name: "מתחם קמפינג", slug: "camping-site", group: "אטרקציות ופנאי" },

  { name: "סניף של רשת", slug: "chain-branch", group: "זכיינות" },
  { name: "זכיינות למסעדה", slug: "restaurant-franchise", group: "זכיינות" },
  { name: "זכיינות לרשת בגדים", slug: "clothing-franchise", group: "זכיינות" },
  { name: "זכיינות למותג קורסים", slug: "courses-franchise", group: "זכיינות" },
  { name: "זכיינות לאפליקציה", slug: "app-franchise", group: "זכיינות" },
  { name: "זכיינות למוצר טכנולוגי", slug: "tech-product-franchise", group: "זכיינות" },

  { name: "חנות טבע", slug: "health-food-store", group: "הזדמנויות עסקיות" },
  { name: "חנות אלקטרוניקה", slug: "electronics-store", group: "הזדמנויות עסקיות" },
  { name: "חנות חיות", slug: "pet-store", group: "הזדמנויות עסקיות" },
  { name: "גן ילדים", slug: "kindergarten", group: "הזדמנויות עסקיות" },
  { name: "פעוטון", slug: "daycare", group: "הזדמנויות עסקיות" },
  { name: "חוגים לילדים", slug: "kids-classes", group: "הזדמנויות עסקיות" },
  { name: "שיעורים פרטיים", slug: "private-lessons", group: "הזדמנויות עסקיות" },
  { name: "מרכז למידה", slug: "learning-center", group: "הזדמנויות עסקיות" },
  { name: "פנסיון לכלבים", slug: "dog-boarding", group: "הזדמנויות עסקיות" },
  { name: "מספרת כלבים", slug: "dog-grooming", group: "הזדמנויות עסקיות" },
  { name: "מאלף כלבים", slug: "dog-trainer", group: "הזדמנויות עסקיות" },
  { name: "חנות ציוד לבעלי חיים", slug: "pet-supplies-store", group: "הזדמנויות עסקיות" },
  { name: "חנות צעצועים", slug: "toy-store", group: "הזדמנויות עסקיות" },
  { name: "יועץ עסקי", slug: "business-consultant", group: "הזדמנויות עסקיות" },
  { name: "יועץ פיננסי", slug: "financial-advisor", group: "הזדמנויות עסקיות" },
  { name: "רואה חשבון", slug: "accountant", group: "הזדמנויות עסקיות" },
  { name: "סוכן ביטוח", slug: "insurance-agent", group: "הזדמנויות עסקיות" },
  { name: "משרד עורכי דין", slug: "law-firm", group: "הזדמנויות עסקיות" },

  { name: "מפעל ייצור", slug: "manufacturing-plant", group: "מפעלים" }, // (*)
  { name: "חברת שילוח ומשלוחים", slug: "shipping-delivery-company", group: "משלוחים והובלות" }, // (*)
  { name: "קליניקה פרטית", slug: "private-clinic", group: "קליניקה ורפואה" }, // (*)

  { name: "מחסנים", slug: "warehouses", group: "לוגיסטיקה" },
  { name: "משרדים", slug: "offices", group: "משרדים" },
];

const CITIES: string[] = [
  "אור יהודה", "אור עקיבא", "אילת", "אשדוד", "אשקלון", "באר יעקב", "באר שבע", "בית שאן", "בית שמש",
  "ביתר עילית", "בני ברק", "בת ים", "גבעת שמואל", "גבעתיים", "דימונה", "הוד השרון",
  "הרצליה", "חדרה", "חולון", "חיפה", "טבריה", "טירת כרמל", "יבנה", "יהוד-מונוסון", "יישובי נתב״ג",
  "יקנעם עילית", "ירושלים", "כפר יונה", "כפר סבא", "כפר קאסם", "כרמיאל", "לוד",
  "מבשרת ציון", "מגדל העמק", "מודיעין", "מודיעין עילית", "מעלה אדומים", "מעלות-תרשיחא",
  "נהריה", "נוף הגליל", "נס ציונה", "נצרת", "נשר", "נתיבות", "נתניה", "עכו", "עמק חפר",
  "עפולה", "ערד", "פרדס חנה", "חריש", "פתח תקווה", "צפת", "קריית אונו", "קריית אתא",
  "קריית ביאליק", "קריית גת", "קריית ים", "קריית מוצקין", "קריית מלאכי", "קריית שמונה",
  "ראש העין", "ראש פינה", "ראשון לציון", "רהט", "רחובות", "רמלה", "רמת גן", "רמת השרון", "רעננה",
  "שדרות", "תל אביב-יפו",
  // יהודה ושומרון
  "אורנית", "אלפי מנשה", "אלקנה", "אפרת", "אריאל", "בית אל", "בית אריה-עופרים", "גבעת זאב", "הר אדר", "יישובי בנימין", "יישובי גוש עציון", "יישובי שומרון", "קדומים", "קרני שומרון", "יישובי בקעת הירדן", "יישובי הר חברון", "מעלה אפרים", "עמנואל", "קריית ארבע",
];

const DEMO_PASSWORD = "Password123!";

async function main() {
  console.log("Seeding category groups...");
  const groupBySlug = new Map<string, string>(); // name -> id
  for (const g of CATEGORY_GROUPS) {
    const row = await prisma.categoryGroup.upsert({
      where: { slug: g.slug },
      update: {},
      create: g,
    });
    groupBySlug.set(g.name, row.id);
  }

  console.log("Seeding categories...");
  const categoryByName = new Map<string, string>(); // name -> id
  for (const c of CATEGORIES) {
    const groupId = groupBySlug.get(c.group);
    if (!groupId) throw new Error(`Unknown group: ${c.group}`);
    const row = await prisma.category.upsert({
      where: { slug: c.slug },
      update: {},
      create: { name: c.name, slug: c.slug, groupId },
    });
    categoryByName.set(c.name, row.id);
  }

  console.log("Seeding cities...");
  const cityByName = new Map<string, string>();
  for (const name of CITIES) {
    const row = await prisma.city.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    cityByName.set(name, row.id);
  }

  console.log("Seeding users...");
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  await prisma.user.upsert({
    where: { email: "admin@ownit.solutions" },
    update: {},
    create: {
      fullName: "מנהל המערכת",
      email: "admin@ownit.solutions",
      phone: "050-0000000",
      passwordHash,
      role: "ADMIN",
    },
  });

  const sellerNames = [
    { name: "דני כהן", email: "danny@example.com" },
    { name: "מיכל לוי", email: "michal@example.com" },
    { name: "יוסי אברהם", email: "yossi@example.com" },
  ];
  const sellers = [];
  for (const s of sellerNames) {
    const seller = await prisma.user.upsert({
      where: { email: s.email },
      update: {},
      create: {
        fullName: s.name,
        email: s.email,
        phone: "050-1234567",
        passwordHash,
        role: "SELLER",
      },
    });
    sellers.push(seller);
  }

  await prisma.user.upsert({
    where: { email: "buyer@example.com" },
    update: {},
    create: {
      fullName: "קונה לדוגמה",
      email: "buyer@example.com",
      phone: "050-7654321",
      passwordHash,
      role: "BUYER",
    },
  });

  console.log("Seeding demo businesses...");
  const cat = (name: string) => {
    const id = categoryByName.get(name);
    if (!id) throw new Error(`Unknown category: ${name}`);
    return id;
  };
  const city = (name: string) => {
    const id = cityByName.get(name);
    if (!id) throw new Error(`Unknown city: ${name}`);
    return id;
  };

  type DemoBusiness = {
    title: string;
    type: "SALE" | "PARTNERSHIP" | "FRANCHISE";
    category: string;
    city: string;
    price: number;
    reasonForSale?: string;
    description: string;
    status: "PENDING" | "PUBLISHED" | "SOLD";
    isFeatured?: boolean;
    mainImageUrl?: string;
    seller: number; // index into sellers
    partnerType?: "INVESTOR" | "ACTIVE" | "SILENT";
    financials?: {
      revenueRange: "UP_TO_500K" | "FROM_500K_TO_1M" | "FROM_1M_TO_2M" | "FROM_2M_TO_4M" | "ABOVE_4M";
      annualRevenue?: number;
      ownerMonthlyProfit?: number;
      otherMonthlyCosts?: number;
      financialsVisibility?: "EXACT" | "RANGE";
      businessAgeYears?: number;
      employeeCount?: number;
    };
  };

  const demoBusinesses: DemoBusiness[] = [
    {
      title: "פיצריה פעילה ומוכרת בלב תל אביב",
      type: "SALE",
      category: "פיצריה",
      city: "תל אביב-יפו",
      price: 650000,
      reasonForSale: "מעבר למגורים בחו״ל",
      description: "פיצריה עם קהל לקוחות קבוע, פועלת כבר 6 שנים, כולל ציוד מלא ומטבח מאובזר.",
      status: "PUBLISHED",
      isFeatured: true,
      mainImageUrl: "/images/pizzeria.jpg",
      seller: 0,
      financials: { revenueRange: "FROM_1M_TO_2M", annualRevenue: 1400000, ownerMonthlyProfit: 17000, otherMonthlyCosts: 28000, financialsVisibility: "EXACT", businessAgeYears: 6, employeeCount: 5 },
    },
    {
      title: "מספרת יוקרה בכפר סבא",
      type: "SALE",
      category: "מספרה",
      city: "כפר סבא",
      price: 320000,
      reasonForSale: "פרישה לגמלאות",
      description: "מספרה מוכרת עם 4 עמדות עבודה, מיקום מעולה במרכז המסחרי.",
      status: "PUBLISHED",
      isFeatured: true,
      mainImageUrl: "/images/hair-salon.jpg",
      seller: 1,
      financials: { revenueRange: "UP_TO_500K", annualRevenue: 480000, otherMonthlyCosts: 9000, businessAgeYears: 4, employeeCount: 3 },
    },
    {
      title: "חנות בגדים ברמת גן - מיקום מעולה",
      type: "SALE",
      category: "חנות בגדים",
      city: "רמת גן",
      price: 280000,
      description: "חנות בגדי נשים עם קהל לקוחות נאמן ומיקום עם תנועת רגל גבוהה.",
      status: "PUBLISHED",
      mainImageUrl: "/images/clothing-store.jpg",
      seller: 2,
    },
    {
      title: "חדר כושר בוטיק בחיפה",
      type: "SALE",
      category: "חדר כושר",
      city: "חיפה",
      price: 890000,
      reasonForSale: "מיזוג עם שותפות אחרת",
      description: "חדר כושר בוטיק עם ציוד חדיש, מנויים פעילים ומאמנים קבועים.",
      status: "PUBLISHED",
      isFeatured: true,
      mainImageUrl: "/images/gym.jpg",
      seller: 0,
      financials: { revenueRange: "FROM_1M_TO_2M", annualRevenue: 1100000, ownerMonthlyProfit: 16000, otherMonthlyCosts: 22000, businessAgeYears: 3, employeeCount: 8 },
    },
    {
      title: "סוכנות דיגיטל עם לקוחות קבועים",
      type: "SALE",
      category: "סוכנות דיגיטל",
      city: "תל אביב-יפו",
      price: 950000,
      description: "סוכנות שיווק דיגיטלי עם תיק לקוחות קבוע וצוות מקצועי, עובדת מהבית.",
      status: "PUBLISHED",
      mainImageUrl: "/images/digital-agency.jpg",
      seller: 1,
      financials: { revenueRange: "FROM_1M_TO_2M", annualRevenue: 1800000, ownerMonthlyProfit: 25000, otherMonthlyCosts: 35000, financialsVisibility: "EXACT", businessAgeYears: 5, employeeCount: 6 },
    },
    {
      title: "בית קפה שכונתי בהרצליה",
      type: "SALE",
      category: "בית קפה",
      city: "הרצליה",
      price: 410000,
      status: "PENDING",
      description: "בית קפה עם ישיבה פנימית וחיצונית, פועל 8 שנים.",
      mainImageUrl: "/images/cafe.jpg",
      seller: 2,
    },
    {
      title: "קליניקת לייזר להשקעה - שותפות",
      type: "PARTNERSHIP",
      category: "קליניקת לייזר",
      city: "פתח תקווה",
      price: 200000,
      description: "מחפשים משקיע להרחבת קליניקת הסרת שיער בלייזר לסניף נוסף.",
      status: "PUBLISHED",
      mainImageUrl: "/images/laser-clinic.jpg",
      seller: 0,
      partnerType: "INVESTOR",
    },
    {
      title: "מוסך מחפש שותף פעיל",
      type: "PARTNERSHIP",
      category: "מוסך",
      city: "אשדוד",
      price: 150000,
      description: "מוסך פעיל עם ביקוש גבוה מחפש שותף פעיל עם ידע מקצועי ברכב.",
      status: "PUBLISHED",
      mainImageUrl: "/images/garage.jpg",
      seller: 1,
      partnerType: "ACTIVE",
    },
    {
      title: "זכיינות למותג מסעדות מוביל",
      type: "FRANCHISE",
      category: "זכיינות למסעדה",
      city: "באר שבע",
      price: 1200000,
      description: "הזדמנות לזכיינות של רשת מסעדות מוכרת עם ליווי מלא ותמיכה שיווקית.",
      status: "PUBLISHED",
      isFeatured: true,
      mainImageUrl: "/images/restaurant-franchise.jpg",
      seller: 2,
    },
    {
      title: "זכיינות לרשת בגדי ילדים",
      type: "FRANCHISE",
      category: "זכיינות לרשת בגדים",
      city: "נתניה",
      price: 550000,
      description: "זכיינות לרשת בגדי ילדים ידועה, כולל התאמת חנות ותמיכה שוטפת.",
      status: "PUBLISHED",
      mainImageUrl: "/images/kids-clothing-franchise.jpg",
      seller: 0,
    },
    {
      title: "מכולת שכונתית שנמכרה לאחרונה",
      type: "SALE",
      category: "מכולת",
      city: "בת ים",
      price: 380000,
      description: "מכולת שכונתית ותיקה עם קהל לקוחות קבוע.",
      status: "SOLD",
      mainImageUrl: "/images/grocery-store.jpg",
      seller: 1,
    },
    {
      title: "סטודיו יוגה שנמכר",
      type: "SALE",
      category: "סטודיו ליוגה",
      city: "רעננה",
      price: 220000,
      description: "סטודיו יוגה מעוצב עם קהל מנויים נאמן.",
      status: "SOLD",
      mainImageUrl: "/images/yoga-studio.jpg",
      seller: 2,
    },
  ];

  for (const b of demoBusinesses) {
    const existing = await prisma.business.findFirst({ where: { title: b.title } });
    if (existing) {
      if (b.mainImageUrl && existing.mainImageUrl !== b.mainImageUrl) {
        await prisma.business.update({
          where: { id: existing.id },
          data: { mainImageUrl: b.mainImageUrl },
        });
        console.log(`  updated image: ${b.title}`);
      }
      continue;
    }

    const business = await prisma.business.create({
      data: {
        title: b.title,
        type: b.type,
        categoryId: cat(b.category),
        cityId: city(b.city),
        price: b.price,
        reasonForSale: b.reasonForSale,
        description: b.description,
        status: b.status,
        isFeatured: b.isFeatured ?? false,
        mainImageUrl: b.mainImageUrl,
        soldAt: b.status === "SOLD" ? new Date() : null,
        viewCount: Math.floor(Math.random() * 200),
        sellerId: sellers[b.seller].id,
        ...(b.financials
          ? { financials: { create: b.financials } }
          : {}),
        ...(b.partnerType
          ? { partnershipDetails: { create: { partnerType: b.partnerType } } }
          : {}),
      },
    });
    console.log(`  created: ${business.title}`);
  }

  console.log("Done seeding.");
  console.log(`Demo login password for all seeded users: ${DEMO_PASSWORD}`);
  console.log(`Admin: admin@ownit.solutions`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
