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
        <AuthSessionProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </AuthSessionProvider>
      </body>
    </html>
  );
}
