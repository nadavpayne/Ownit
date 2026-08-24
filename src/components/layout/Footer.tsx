import Link from "next/link";
import { Logo } from "@/components/layout/Logo";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-10 text-sm text-slate-500">
        <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
          <Logo className="text-lg" />
          <p>המרקטפלייס לקנייה ומכירה של עסקים בישראל</p>
          <div className="flex gap-4">
            <Link href="/" className="hover:text-brand-600">דף הבית</Link>
            <Link href="/add-business" className="hover:text-brand-600">פרסום עסק</Link>
            <Link href="/faq" className="hover:text-brand-600">שאלות ותשובות</Link>
          </div>
        </div>
        <p className="mt-6 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} Ownit. כל הזכויות שמורות.
        </p>
      </div>
    </footer>
  );
}
