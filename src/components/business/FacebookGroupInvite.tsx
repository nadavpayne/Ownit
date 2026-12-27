import { facebookGroupHref, type GroupLinkSource } from "@/lib/facebookGroup";

/** Invites a buyer to Ownit's Facebook group, where businesses for sale by their owners are posted daily. */
export function FacebookGroupInvite({ source, className = "" }: { source: GroupLinkSource; className?: string }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-slate-50 p-4 ${className}`}>
      <p className="font-bold text-slate-900">רוצים לראות עוד עסקים?</p>
      <p className="mt-1 text-sm text-slate-600">בקבוצת הפייסבוק שלנו עולים כל יום עסקים חדשים למכירה, בלי תיווך.</p>
      {/* A plain link: /group is a redirect out of the site, which next/link would prefetch and count */}
      <a
        href={facebookGroupHref(source)}
        target="_blank"
        rel="noopener nofollow"
        className="mt-3 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:border-brand-500 hover:bg-brand-50"
      >
        <svg viewBox="0 0 24 24" fill="#1877F2" className="h-5 w-5" aria-hidden="true">
          <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
        </svg>
        הצטרפות לקבוצה
      </a>
    </div>
  );
}
