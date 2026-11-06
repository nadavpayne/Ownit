import type { Metadata } from "next";
import { LEGAL_DETAILS } from "@/content/legal/config";
import { socialMetadata } from "@/lib/seo/social";

const TITLE = "הצהרת נגישות";
const DESCRIPTION = "הצהרת הנגישות של Ownit: מה עשינו כדי שהאתר יהיה נגיש לכולם, ואיך פונים אלינו אם משהו לא עובד.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...socialMetadata({ title: `${TITLE} | Ownit`, description: DESCRIPTION, url: "/accessibility" }),
};

// Accessibility statement, as required by the Equal Rights for Persons with
// Disabilities (Service Accessibility Adjustments) Regulations, 2013, reg. 35.
// Keep it truthful: list only adjustments that really exist, and update the
// date whenever it changes.
const LAST_UPDATED = "14.10.2026";
const CONTACT_EMAIL = LEGAL_DETAILS.privacyEmail;
const CONTACT_PHONE = LEGAL_DETAILS.phone;

export default function AccessibilityPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 leading-relaxed text-slate-700">
      <h1 className="text-2xl font-extrabold text-slate-900 md:text-3xl">הצהרת נגישות</h1>
      <p className="mt-2 text-sm text-slate-500">עודכנה לאחרונה: {LAST_UPDATED}</p>

      <section className="mt-8">
        <p>
          ב-Ownit אנחנו רוצים שכל אחד ואחת יוכלו לקנות ולמכור עסק בקלות, כולל אנשים עם מוגבלות. אנו פועלים להנגיש את האתר
          בהתאם לתקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות), התשע&quot;ג-2013, ולתקן הישראלי ת&quot;י 5568,
          המבוסס על הנחיות <span dir="ltr">WCAG 2.0</span> ברמה <span dir="ltr">AA</span>.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-bold text-slate-900">מה עשינו באתר</h2>
        <ul className="mt-3 list-disc ps-6 marker:text-brand-600">
          <li>האתר מוגדר בעברית ובכיוון ימין-לשמאל, כך שקוראי מסך מקריאים אותו נכון.</li>
          <li>קישור &quot;דילוג לתוכן הראשי&quot; בתחילת כל עמוד, למשתמשי מקלדת וקוראי מסך.</li>
          <li>אפשר לנווט באתר ולמלא את הטפסים באמצעות המקלדת בלבד, ושדה שנבחר מסומן במסגרת בולטת.</li>
          <li>לכל שדה בטופס יש תווית, ושדות חובה מסומנים. הודעות שגיאה ואישור מוצגות בטקסט ליד הטופס.</li>
          <li>לתמונות שמעבירות מידע יש טקסט חלופי, ותמונות קישוטיות מוסתרות מקוראי מסך. תמונות שאינן של העסק עצמו מסומנות &quot;תמונה להמחשה&quot;.</li>
          <li>האתר מותאם לטלפונים ולמסכים בכל גודל, ואפשר להגדיל את התצוגה עם הזום של הדפדפן בלי שהתוכן ייחתך.</li>
          <li>מבנה העמודים מבוסס על כותרות ורכיבי HTML סטנדרטיים, ללא תוכן מהבהב או מתחלף אוטומטית שאי אפשר לעצור.</li>
          <li>האתר מכבד את הגדרת &quot;הפחתת תנועה&quot; של מערכת ההפעלה ומבטל אנימציות ומעברים למי שהפעיל אותה.</li>
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-bold text-slate-900">תפריט הנגישות</h2>
        <p className="mt-3">
          בכל עמוד באתר יש כפתור נגישות בפינה השמאלית התחתונה. הוא פותח תפריט שאפשר להפעיל באמצעות המקלדת (מקש Tab
          למעבר בין האפשרויות ומקש Esc לסגירה), ובו ההתאמות הבאות:
        </p>
        <ul className="mt-3 list-disc ps-6 marker:text-brand-600">
          <li>הגדלת הטקסט בשלוש דרגות (110%, 125% ו-150%) והקטנתו חזרה.</li>
          <li>ניגודיות גבוהה: רקע שחור, טקסט לבן וקישורים בצהוב.</li>
          <li>תצוגה בגווני אפור.</li>
          <li>הדגשת כל הקישורים בקו תחתון ובמסגרת.</li>
          <li>גופן קריא ופשוט יותר.</li>
          <li>הגדלת המרווח בין השורות, בין האותיות ובין המילים.</li>
          <li>עצירת אנימציות ומעברים.</li>
          <li>סמן עכבר גדול.</li>
          <li>הדגשה בולטת של הרכיב שנבחר במקלדת.</li>
          <li>איפוס כל ההגדרות בלחיצה אחת.</li>
        </ul>
        <p className="mt-3">ההגדרות נשמרות בדפדפן שלכם וחלות על כל עמודי האתר, עד שתאפסו אותן.</p>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-bold text-slate-900">מה עוד לא נגיש</h2>
        <p className="mt-3">למרות המאמצים, ייתכן שעדיין יש חלקים שאינם נגישים במלואם. אלה המגבלות שידועות לנו:</p>
        <ul className="mt-3 list-disc ps-6 marker:text-brand-600">
          <li>תמונות ומסמכים שמוכרים מעלים לאתר אינם בשליטתנו, וייתכן שאינם כוללים תיאור מלא.</li>
          <li>האתר טרם עבר בדיקת נגישות מלאה של מורשה/ית נגישות. אנו מתכננים לבצע אותה ולעדכן כאן.</li>
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-bold text-slate-900">נתקלתם בבעיה? ספרו לנו</h2>
        <p className="mt-3">
          אם משהו באתר לא נגיש לכם, או שיש לכם הצעה לשיפור, נשמח לשמוע ולתקן. כדי שנוכל לטפל מהר, כתבו לנו באיזה עמוד
          הבעיה, מה ניסיתם לעשות, ובאיזה דפדפן או טכנולוגיה מסייעת השתמשתם.
        </p>
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-2xl border border-slate-200 bg-white p-5 text-sm">
          <dt className="text-slate-500">רכז/ת הנגישות</dt>
          <dd className="font-semibold text-slate-900">צוות Ownit</dd>
          <dt className="text-slate-500">טלפון</dt>
          <dd>
            <a href={`tel:${CONTACT_PHONE.replace(/-/g, "")}`} className="font-semibold text-brand-700 hover:underline" dir="ltr">
              {CONTACT_PHONE}
            </a>
          </dd>
          <dt className="text-slate-500">אימייל</dt>
          <dd>
            <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-brand-700 hover:underline" dir="ltr">
              {CONTACT_EMAIL}
            </a>
          </dd>
        </dl>
        <p className="mt-3 text-sm text-slate-500">נחזור אליכם תוך 5 ימי עסקים.</p>
      </section>
    </div>
  );
}
