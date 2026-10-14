import type { Metadata } from "next";
import { Heebo } from "next/font/google";
import { AuthSessionProvider } from "@/components/providers/AuthSessionProvider";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { DevStylesheetRefresh } from "@/components/layout/DevStylesheetRefresh";
import { TrafficSourceTracker } from "@/components/layout/TrafficSourceTracker";
import { AccessibilityWidget } from "@/components/accessibility/AccessibilityWidget";
import { A11Y_BOOT_SCRIPT } from "@/components/accessibility/a11ySettings";
import "./globals.css";
import "./accessibility.css";

const heebo = Heebo({
  variable: "--font-heebo",
  subsets: ["hebrew", "latin"],
});

export const metadata: Metadata = {
  title: "Ownit - קנייה ומכירה של עסקים",
  description: "המרקטפלייס לקנייה ומכירה של עסקים בישראל",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  // suppressHydrationWarning: the boot script adds saved accessibility classes to <html> before hydration
  return (
    <html lang="he" dir="rtl" className={`${heebo.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: A11Y_BOOT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <DevStylesheetRefresh />
        <TrafficSourceTracker />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:right-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-semibold focus:text-brand-700 focus:shadow-lg focus:ring-2 focus:ring-brand-500"
        >
          דילוג לתוכן הראשי
        </a>
        <AuthSessionProvider>
          <Navbar />
          <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">{children}</main>
          <Footer />
        </AuthSessionProvider>
        <AccessibilityWidget />
      </body>
    </html>
  );
}
