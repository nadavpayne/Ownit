import type { Metadata } from "next";
import { allImageCredits } from "@/lib/images";

export const metadata: Metadata = { title: "רישיונות וקרדיטים" };

// Third-party material used on the site and the license each one is used under.
// When adding a font, icon set, photo or library, add it here too.

const SOFTWARE: { name: string; license: string; url: string }[] = [
  { name: "Next.js", license: "MIT", url: "https://github.com/vercel/next.js/blob/canary/license.md" },
  { name: "React", license: "MIT", url: "https://github.com/facebook/react/blob/main/LICENSE" },
  { name: "Auth.js (next-auth)", license: "ISC", url: "https://github.com/nextauthjs/next-auth/blob/main/LICENSE" },
  { name: "Prisma", license: "Apache-2.0", url: "https://github.com/prisma/prisma/blob/main/LICENSE" },
  { name: "node-postgres", license: "MIT", url: "https://github.com/brianc/node-postgres/blob/master/LICENSE" },
  { name: "OpenNext for Cloudflare", license: "MIT", url: "https://github.com/opennextjs/opennextjs-cloudflare/blob/main/LICENSE" },
  { name: "Tailwind CSS", license: "MIT", url: "https://github.com/tailwindlabs/tailwindcss/blob/main/LICENSE" },
  { name: "Zod", license: "MIT", url: "https://github.com/colinhacks/zod/blob/main/LICENSE" },
  { name: "bcrypt.js", license: "BSD-3-Clause", url: "https://github.com/dcodeIO/bcrypt.js/blob/main/LICENSE" },
  { name: "Resend", license: "MIT", url: "https://github.com/resend/resend-node/blob/canary/LICENSE" },
];

const linkClass = "font-semibold text-brand-700 underline-offset-2 hover:underline";

export default function LicensesPage() {
  const photos = allImageCredits();

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 leading-relaxed text-slate-700">
      <h1 className="text-2xl font-extrabold text-slate-900 md:text-3xl">רישיונות וקרדיטים</h1>
      <p className="mt-2 text-slate-500">
        האתר משתמש בגופנים, אייקונים, תמונות ותוכנות של צד שלישי, כולם ברישיון שמתיר שימוש מסחרי. הנה הפירוט.
      </p>

      <section className="mt-10">
        <h2 className="text-lg font-bold text-slate-900">גופן</h2>
        <p className="mt-2">
          <span dir="ltr">Heebo</span> מאת עודד עזר, ברישיון{" "}
          <a href="https://openfontlicense.org/" target="_blank" rel="noopener noreferrer" className={linkClass} dir="ltr">
            SIL Open Font License 1.1
          </a>
          . הגופן מוגש מהשרת של Ownit עצמו.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-bold text-slate-900">אייקונים</h2>
        <p className="mt-2">
          חלק מהאייקונים מבוססים על{" "}
          <a href="https://lucide.dev/license" target="_blank" rel="noopener noreferrer" className={linkClass} dir="ltr">
            Lucide
          </a>
          . שאר האייקונים צוירו עבור Ownit.
        </p>
        <p className="mt-1 text-left text-sm text-slate-500" dir="ltr">
          Lucide: ISC License, © Lucide Contributors. Portions © Cole Bemis, as part of Feather (MIT License).
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-bold text-slate-900">תמונות להמחשה</h2>
        <p className="mt-2">
          תמונות שמסומנות &quot;תמונה להמחשה&quot; לקוחות מוויקישיתוף (Wikimedia Commons), ורובן בנחלת הכלל. אלה
          שהרישיון שלהן מחייב קרדיט:
        </p>
        <ul className="mt-3 flex flex-col gap-2 text-sm">
          {photos.map((p) => (
            <li key={p.file}>
              <a href={p.sourceUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>
                צילום: <span dir="ltr">{p.author}</span>
              </a>{" "}
              ·{" "}
              <a href={p.licenseUrl} target="_blank" rel="noopener noreferrer" className={linkClass} dir="ltr">
                {p.license}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-slate-500">שאר התמונות של עסקים באתר הועלו על ידי המוכרים.</p>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-bold text-slate-900">תוכנות קוד פתוח</h2>
        <p className="mt-2">
          האתר בנוי על ספריות קוד פתוח ברישיונות מתירניים, שמתירים שימוש מסחרי ולא מחייבים לפרסם את קוד המקור של
          Ownit. העיקריות:
        </p>
        <ul className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
          {SOFTWARE.map((s) => (
            <li key={s.name} dir="ltr" className="text-right">
              <a href={s.url} target="_blank" rel="noopener noreferrer" className={linkClass}>
                {s.name}
              </a>{" "}
              <span className="text-slate-500">— {s.license}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
