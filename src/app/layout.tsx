import { Suspense } from "react";
import type { Metadata } from "next";
import { Heebo } from "next/font/google";
import Script from "next/script";
import { AuthSessionProvider } from "@/components/providers/AuthSessionProvider";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { getSiteStats } from "@/lib/queries";
import { DevStylesheetRefresh } from "@/components/layout/DevStylesheetRefresh";
import { TrafficSourceTracker } from "@/components/layout/TrafficSourceTracker";
import { GoogleAnalytics } from "@/components/layout/GoogleAnalytics";
import { MetaPixel } from "@/components/layout/MetaPixel";
import { Analytics } from "@vercel/analytics/next";
import { CookieBanner } from "@/components/layout/CookieBanner";
import { NavigationProgress } from "@/components/layout/NavigationProgress";
import { AccessibilityWidget } from "@/components/accessibility/AccessibilityWidget";
import { BackToTop } from "@/components/layout/BackToTop";
import { A11Y_BOOT_SCRIPT } from "@/components/accessibility/a11ySettings";
import { CONSENT_BOOT_SCRIPT, GA_ID } from "@/lib/analyticsConfig";
import { DEFAULT_TITLE, SITE_URL } from "@/lib/seo/site";
import { socialMetadata } from "@/lib/seo/social";
import "./globals.css";
import "./accessibility.css";

const heebo = Heebo({
  variable: "--font-heebo",
  subsets: ["hebrew", "latin"],
});

// Pages set `title` as a plain string and the template adds "| Ownit".
// No site-wide description: every indexable page sets its own, so none shows the home page's.
// Share tags default to the generic Ownit card (app/opengraph-image.tsx); pages override via socialMetadata().
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: DEFAULT_TITLE, template: "%s | Ownit" },
  ...socialMetadata({ title: DEFAULT_TITLE }),
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // The live listing count beside "עסקים למכירה" in the phone menu (cached for an hour)
  const { listings } = await getSiteStats();
  // suppressHydrationWarning: the boot script adds saved accessibility classes to <html> before hydration
  return (
    <html lang="he" dir="rtl" className={`${heebo.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: A11Y_BOOT_SCRIPT }} />
        {/* New-listings feed (app/feed.xml) on every page; a plain tag, since pages' own `alternates` would replace a metadata one */}
        <link rel="alternate" type="application/rss+xml" title="Ownit – עסקים חדשים למכירה" href="/feed.xml" />
      </head>
      <body className="flex min-h-full flex-col">
        <DevStylesheetRefresh />
        <TrafficSourceTracker />
        {/* Consent Mode v2 defaults: must run before gtag.js, and beforeInteractive only works in this file */}
        {GA_ID && (
          <Script id="ga-consent-default" strategy="beforeInteractive">
            {CONSENT_BOOT_SCRIPT}
          </Script>
        )}
        <GoogleAnalytics />
        {/* Meta Pixel: loads only after the visitor accepts cookies on the banner */}
        <MetaPixel />
        {/* Vercel Web Analytics: cookieless, so it counts visitors who declined the GA cookies too */}
        <Analytics />
        <Suspense fallback={null}>
          <NavigationProgress />
        </Suspense>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:right-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-semibold focus:text-brand-700 focus:shadow-lg focus:ring-2 focus:ring-brand-500"
        >
          דילוג לתוכן הראשי
        </a>
        <AuthSessionProvider>
          <Navbar listingCount={listings} />
          <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">{children}</main>
          <Footer />
        </AuthSessionProvider>
        <CookieBanner />
        <BackToTop />
        <AccessibilityWidget />
      </body>
    </html>
  );
}
