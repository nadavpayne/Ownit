import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import { getSiteStats } from "@/lib/queries";
import { breadcrumbJsonLd } from "@/lib/seo/jsonLd";
import { CONTACT, ORG_FACTS } from "@/lib/seo/site";
import { MONTHLY_VISITORS } from "@/lib/siteTraffic";
import { socialMetadata } from "@/lib/seo/social";

const TITLE = "אודות Ownit";
const DESCRIPTION =
  "Ownit היא פלטפורמה ישראלית לקנייה ומכירה של עסקים: בעלי עסקים מפרסמים ישירות, קונים מחפשים ומסננים, ופניות עוברות דרך צוות Ownit – בלי מתווך ובלי עמלת תיווך.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/about" },
  ...socialMetadata({ title: `${TITLE} | Ownit`, description: DESCRIPTION, url: "/about" }),
};

// Live numbers, refreshed hourly
export const revalidate = 3600;

const LINK = "font-semibold text-brand-700 underline-offset-2 hover:underline";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}

// What Ownit is and how it works, in plain facts (also what AI and search engines read about the site)
export default async function AboutPage() {
  const stats = await getSiteStats();
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 leading-relaxed text-slate-700">
      <JsonLd data={breadcrumbJsonLd([{ name: "דף הבית", path: "/" }, { name: TITLE, path: "/about" }])} />
      <h1 className="text-2xl font-extrabold text-slate-900 md:text-3xl">{TITLE}</h1>
      <p className="mt-4 text-lg">{DESCRIPTION}</p>
      <p className="mt-3">
        Ownit נוסדה על ידי <strong className="text-slate-900">{ORG_FACTS.founder.name}</strong>, ומופעלת מ{ORG_FACTS.city.name}. היא
        פועלת בכל הארץ, ומאחוריה צוות קטן שבודק כל מודעה לפני שהיא עולה ומעביר את הפניות של הקונים למוכרים.
      </p>

      {stats.listings > 0 && (
        <p className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5">
          כרגע מוצעים ב-Ownit <strong className="text-slate-900">{stats.listings} עסקים למכירה</strong>, ב-
          {stats.cities} ערים וב-{stats.categories} תחומים – ממסעדות וקיוסקים ועד מפעלים, זכיינות ועסקים דיגיטליים.
          {stats.sold > 0 && <> עד היום נמכרו <strong className="text-slate-900">{stats.sold} עסקים</strong> שפורסמו ב-Ownit.</>} האתר
          מקבל מעל {MONTHLY_VISITORS.toLocaleString("en-US")} מבקרים בחודש.{" "}
          <Link href="/businesses" className={LINK}>לכל העסקים למכירה</Link>
        </p>
      )}

      <Section title="למוכרים">
        <p>
          בעלי עסקים מפרסמים את העסק בעצמם, בכמה שלבים פשוטים: תחום, מיקום, מחיר, תיאור, תמונות ונתונים כספיים. אין מתווך ואין עמלה על
          המכירה. <Link href="/faq" className={LINK}>כמה עולה לפרסם?</Link>
        </p>
        <p>
          מוכרים שמצרפים מסמכים כספיים – דוחות מע״מ, דוח רווח והפסד או דוח שנתי – יכולים לקבל תג <strong className="text-slate-900">מחזור מאומת</strong>{" "}
          אחרי בדיקה של צוות Ownit. המסמכים נשמרים באחסון פרטי ולא מועברים לקונים.
        </p>
        <p>פרטי הקשר של המוכר לא מוצגים במודעה, ואת הכתובת המדויקת אפשר להציג רק לצוות Ownit.</p>
      </Section>

      <Section title="לקונים">
        <p>
          החיפוש והפנייה בחינם. אפשר לסנן לפי תחום, עיר או אזור, טווח מחירים ורווח חודשי, ולשמור חיפוש כדי לקבל עדכון במייל כשעולה עסק
          מתאים.
        </p>
        <p>פנייה על עסק מגיעה קודם לצוות Ownit, שבודק אותה ומעביר אותה למוכר אם היא רלוונטית.</p>
      </Section>

      <Section title="כלים">
        <p>
          <Link href="/calculator" className={LINK}>מחשבון שווי עסק</Link> – הערכת שווי ראשונית לפי ענף, עיר, מחזור ורווח, עם עסקים דומים
          שמוצעים באתר.{" "}
          <Link href="/dream-business" className={LINK}>עסק החלומות</Link> – מתארים את העסק שמחפשים, ומקבלים עדכון כשעולה עסק מתאים.
        </p>
      </Section>

      {(CONTACT.email || CONTACT.phone) && (
        <Section title="יצירת קשר">
          <p>
            {CONTACT.email && (
              <a href={`mailto:${CONTACT.email}`} className={LINK} dir="ltr">{CONTACT.email}</a>
            )}
            {CONTACT.email && CONTACT.phone && " · "}
            {CONTACT.phone && (
              <a href={`tel:${CONTACT.phone.replace(/-/g, "")}`} className={LINK} dir="ltr">{CONTACT.phone}</a>
            )}
          </p>
        </Section>
      )}
    </article>
  );
}
