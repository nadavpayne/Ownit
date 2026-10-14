import type { Metadata } from "next";
import { Heebo } from "next/font/google";
import { AuthSessionProvider } from "@/components/providers/AuthSessionProvider";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { DevStylesheetRefresh } from "@/components/layout/DevStylesheetRefresh";
import { TrafficSourceTracker } from "@/components/layout/TrafficSourceTracker";
import "./globals.css";

const heebo = Heebo({
  variable: "--font-heebo",
  subsets: ["hebrew", "latin"],
});

export const metadata: Metadata = {
  title: "Ownit - קנייה ומכירה של עסקים",
  description: "המרקטפלייס לקנייה ומכירה של עסקים בישראל",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="he" dir="rtl" className={`${heebo.variable} h-full antialiased`}>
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
      </body>
    </html>
  );
}
