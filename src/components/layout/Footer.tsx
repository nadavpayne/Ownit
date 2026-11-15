import Link from "next/link";
import { CookieSettingsButton } from "@/components/layout/CookieSettingsButton";
import { Logo } from "@/components/layout/Logo";
import { SocialLinks } from "@/components/layout/SocialLinks";
import { GUIDES } from "@/content/guides";
import { getTopCategoryGroups } from "@/lib/queries";
import { CONTACT } from "@/lib/seo/site";
import { LEGAL_DETAILS as L } from "@/content/legal/config";
import { PaymentBadges } from "@/components/checkout/PaymentBadges";
import { browsePath } from "@/lib/seo/slugs";

const LINK = "hover:text-brand-600";

function Column({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      {/* Not a heading: the page's own H2s carry its outline */}
      <p className="mb-3 text-sm font-bold text-slate-900">{title}</p>
      <ul className="space-y-2">{children}</ul>
    </div>
  );
}

/** Site footer: top categories, tools, help, contact and the legal links. */
export async function Footer() {
  const categories = await getTopCategoryGroups();
  const whatsapp = CONTACT.whatsappNumber && `https://wa.me/${CONTACT.whatsappNumber}`;

  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-10 text-sm text-slate-500">
        <div className="flex flex-col gap-8 md:flex-row md:justify-between">
          <div className="max-w-xs">
            <Logo height={26} />
            <p className="mt-3">המרקטפלייס לקנייה ומכירה של עסקים בישראל</p>
            <SocialLinks />
          </div>

          <nav aria-label="קישורים באתר" className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {categories.length > 0 && (
              <Column title="עסקים למכירה">
                {categories.map((c) => (
                  <li key={c.slug}>
                    <Link href={browsePath({ category: c.slug })} className={LINK}>{c.name}</Link>
                  </li>
                ))}
                <li>
                  <Link href="/businesses" className="font-semibold text-brand-700 hover:underline">כל העסקים ←</Link>
                </li>
              </Column>
            )}
            <Column title="כלים ומידע">
              <li><Link href="/add-business" className={LINK}>פרסום עסק</Link></li>
              <li><Link href="/pricing" className={LINK}>מחירים</Link></li>
              <li><Link href="/calculator" className={LINK}>מחשבון שווי עסק</Link></li>
              <li><Link href="/business-index" className={LINK}>מדד העסקים</Link></li>
              <li><Link href="/dream-business" className={LINK}>עסק החלומות</Link></li>
              {GUIDES.length > 0 && <li><Link href="/guides" className={LINK}>מדריכים</Link></li>}
              <li><Link href="/faq" className={LINK}>שאלות ותשובות</Link></li>
              <li><Link href="/about" className={LINK}>אודות Ownit</Link></li>
            </Column>
            <Column title="יצירת קשר">
              {CONTACT.email && (
                <li><a href={`mailto:${CONTACT.email}`} className={LINK} dir="ltr">{CONTACT.email}</a></li>
              )}
              {CONTACT.phone && (
                <li><a href={`tel:${CONTACT.phone.replace(/-/g, "")}`} className={LINK} dir="ltr">{CONTACT.phone}</a></li>
              )}
              {whatsapp && (
                <li><a href={whatsapp} target="_blank" rel="noopener" className={LINK}>וואטסאפ</a></li>
              )}
              {CONTACT.instagramUrl && (
                <li><a href={CONTACT.instagramUrl} target="_blank" rel="noopener" className={LINK}>אינסטגרם</a></li>
              )}
            </Column>
          </nav>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t border-slate-100 pt-6 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Ownit. כל הזכויות שמורות.</p>
          <Link href="/terms" className={LINK}>תקנון</Link>
          <Link href="/privacy" className={LINK}>מדיניות פרטיות</Link>
          <Link href="/refund-policy" className={LINK}>מדיניות ביטולים והחזרים</Link>
          <CookieSettingsButton className={LINK} />
          <Link href="/accessibility" className={LINK}>הצהרת נגישות</Link>
          <Link href="/licenses" className={LINK}>רישיונות וקרדיטים</Link>
        </div>
        {/* The business behind the site, as card companies and consumer law expect to see it */}
        <p className="mt-3 text-center text-xs text-slate-500">
          {L.entityName} | {L.entityId} | {L.address} | <span dir="ltr">{L.phone}</span> | {L.privacyEmail}
        </p>
        <PaymentBadges className="mt-3 justify-center" />
      </div>
    </footer>
  );
}
