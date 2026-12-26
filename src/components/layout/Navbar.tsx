"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { Logo } from "@/components/layout/Logo";
import { SKIP_SESSION_PING_ATTR } from "@/components/providers/SessionActivity";
import { newLeadCount } from "@/actions/leadAdmin";

/** The count of new buyer inquiries beside "ניהול"; hidden at 0. */
function LeadBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="ms-1.5 rounded-full bg-brand-600 px-2 py-0.5 text-xs font-semibold text-white" aria-label={`${count} פניות חדשות`}>
      {count}
    </span>
  );
}

const NAV_LINKS = [
  { href: "/businesses", label: "עסקים למכירה" },
  { href: "/add-business", label: "פרסום עסק למכירה" },
  { href: "/dream-business", label: "עסק החלומות" },
  { href: "/calculator", label: "מחשבון שווי" },
];

/** `listingCount`: live listings, shown beside "עסקים למכירה" in the phone menu. */
export function Navbar({ listingCount }: { listingCount: number }) {
  const { data: session, status } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const isAdmin = status === "authenticated" && session?.user?.role === "ADMIN";
  const [leads, setLeads] = useState(0);
  // Home page: no bar at the top, the logo and links sit on the hero photo. The white bar
  // returns once the visitor scrolls (or opens the phone menu), so the links stay readable.
  const isHome = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    if (!isHome) return;
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isHome]);
  const overPhoto = isHome && !scrolled && !menuOpen;

  // Admins only: fetched in the browser so the shared header stays cached for everyone else.
  // Re-read on each page change, so handling a lead updates the badge.
  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;
    newLeadCount()
      .then((n) => !cancelled && setLeads(n))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isAdmin, pathname]);

  // Always land on the home page: reloading the current one can 404, e.g. on your own listing
  // that is still awaiting approval and only visible to you. Navigate client-side, as a
  // server-built signOut URL can carry the dev server's bind address.
  async function handleSignOut() {
    setMenuOpen(false);
    await signOut({ redirect: false });
    router.push("/");
    router.refresh();
  }

  return (
    // Home: the negative margin lets the hero photo start at the very top, behind the links
    <header
      className={`sticky top-0 z-40 border-b transition-colors duration-200 ${isHome ? "-mb-[65px]" : ""} ${
        overPhoto ? "border-transparent bg-transparent" : "border-slate-200 bg-white/95 backdrop-blur"
      }`}
    >
      {/* A faint shade along the bottom edge, fading upward */}
      {!overPhoto && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-7 bg-gradient-to-t from-slate-200/40 to-transparent" />
      )}
      {/* Phones and tablets: menu on the right, logo centred, account icon on the left */}
      <nav className="mx-auto grid h-16 max-w-6xl grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 px-4 lg:hidden">
        <button
          className="justify-self-start rounded-lg p-2 text-slate-700"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="תפריט"
          aria-expanded={menuOpen}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <Link href="/" aria-label="Ownit — דף הבית">
          <Logo height={28} />
        </Link>
        <Link
          href={status === "authenticated" ? "/account" : "/join"}
          aria-label={status === "authenticated" ? "החשבון שלי" : "התחברות או הרשמה"}
          className="justify-self-end rounded-lg p-2 text-slate-700"
        >
          <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
            <circle cx="12" cy="8" r="4.5" />
            <path d="M3.5 21.5c0-4.7 3.8-7.5 8.5-7.5s8.5 2.8 8.5 7.5z" />
          </svg>
          <span className="sr-only">{status === "authenticated" ? "החשבון שלי" : "התחברות או הרשמה"}</span>
        </Link>
      </nav>

      {/* Desktop: the full width of the screen, the links beside the logo and the account buttons at the far left (owner's choice) */}
      <nav className={`hidden h-16 items-center justify-between gap-6 px-6 lg:flex min-[1400px]:px-10 ${overPhoto ? "[&_a.text-slate-600:not(:hover)]:text-[#0a2d4a] [&_a.text-slate-700:not(:hover)]:text-[#0a2d4a]" : ""}`}>
        <div className="flex shrink-0 items-center gap-5 whitespace-nowrap min-[1400px]:gap-9">
          <Link href="/" className="shrink-0 min-[1400px]:me-3">
            <Logo height={34} />
          </Link>
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-slate-700 min-[1400px]:text-base hover:text-brand-600"
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="flex min-w-0 items-center gap-3 whitespace-nowrap min-[1400px]:gap-5">
          {status === "authenticated" ? (
            <>
              {/* On the home photo these sit over the tower's striped windows, so they get a light pill */}
              <div className={`flex min-w-0 items-center gap-3 min-[1400px]:gap-5 ${overPhoto ? "rounded-full bg-white/85 px-4 py-2 min-[1400px]:px-5" : ""}`}>
                {session.user?.role === "ADMIN" && (
                  <Link
                    href="/admin"
                    className="flex items-center text-sm font-medium text-slate-700 min-[1400px]:text-base hover:text-brand-600"
                  >
                    ניהול
                    <LeadBadge count={isAdmin ? leads : 0} />
                  </Link>
                )}
                <Link href="/my-businesses" className="text-sm font-medium text-slate-700 min-[1400px]:text-base hover:text-brand-600">
                  העסקים שלי
                </Link>
                <Link href="/favorites" className="text-sm font-medium text-slate-700 min-[1400px]:text-base hover:text-brand-600">
                  ♡ מועדפים
                </Link>
                <Link href="/account" className="min-w-0 max-w-40 truncate text-sm text-slate-600 min-[1400px]:max-w-60 min-[1400px]:text-base hover:text-brand-600" title="החשבון שלי">
                  שלום, {session.user?.name}
                </Link>
              </div>
              <button
                onClick={handleSignOut}
                {...{ [SKIP_SESSION_PING_ATTR]: true }}
                className="shrink-0 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium min-[1400px]:px-6 min-[1400px]:text-base text-white hover:bg-brand-700"
              >
                התנתקות
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg border border-brand-600 bg-white px-4 py-2 text-sm font-medium min-[1400px]:px-6 min-[1400px]:text-base text-brand-600 hover:bg-brand-50"
              >
                התחברות
              </Link>
              <Link
                href="/register"
                className="shrink-0 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium min-[1400px]:px-6 min-[1400px]:text-base text-white hover:bg-brand-700"
              >
                הרשמה
              </Link>
            </>
          )}
        </div>
      </nav>

      {menuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden">
          <div className="flex flex-col gap-3">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-slate-700"
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
                {link.href === "/businesses" && listingCount > 0 && (
                  <span className="ms-1.5 text-slate-400">({listingCount})</span>
                )}
              </Link>
            ))}
            <hr className="border-slate-200" />
            {status === "authenticated" ? (
              <>
                {session.user?.role === "ADMIN" && (
                  <Link
                    href="/admin"
                    className="text-sm font-medium text-slate-700"
                    onClick={() => setMenuOpen(false)}
                  >
                    ניהול
                    <LeadBadge count={isAdmin ? leads : 0} />
                  </Link>
                )}
                <Link href="/my-businesses" className="text-sm font-medium text-slate-700" onClick={() => setMenuOpen(false)}>
                  העסקים שלי
                </Link>
                <Link href="/favorites" className="text-sm font-medium text-slate-700" onClick={() => setMenuOpen(false)}>
                  המועדפים שלי
                </Link>
                <Link href="/account" className="text-sm font-medium text-slate-700" onClick={() => setMenuOpen(false)}>
                  החשבון שלי
                </Link>
                <button
                  onClick={handleSignOut}
                  {...{ [SKIP_SESSION_PING_ATTR]: true }}
                  className="text-right text-sm font-medium text-slate-700"
                >
                  התנתקות ({session.user?.name})
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="text-sm font-medium text-slate-700" onClick={() => setMenuOpen(false)}>
                  התחברות
                </Link>
                <Link href="/register" className="text-sm font-medium text-brand-600" onClick={() => setMenuOpen(false)}>
                  הרשמה
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
