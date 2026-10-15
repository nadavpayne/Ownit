import Link from "next/link";
import { Logo } from "@/components/layout/Logo";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-10 text-sm text-slate-500">
        <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
          <Logo height={26} />
          <p>המרקטפלייס לקנייה ומכירה של עסקים בישראל</p>
          <div className="flex gap-4">
            <Link href="/" className="hover:text-brand-600">דף הבית</Link>
            <Link href="/add-business" className="hover:text-brand-600">פרסום עסק</Link>
            <Link href="/faq" className="hover:text-brand-600">שאלות ותשובות</Link>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Ownit. כל הזכויות שמורות.</p>
          <Link href="/terms" className="hover:text-brand-600">תקנון</Link>
          <Link href="/privacy" className="hover:text-brand-600">מדיניות פרטיות</Link>
          <Link href="/accessibility" className="hover:text-brand-600">הצהרת נגישות</Link>
          <Link href="/licenses" className="hover:text-brand-600">רישיונות וקרדיטים</Link>
        </div>
      </div>
    </footer>
  );
}
