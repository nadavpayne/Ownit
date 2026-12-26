import type { Metadata } from "next";
import Link from "next/link";
import { SearchBar } from "@/components/home/SearchBar";
import { HeroBackground, HERO_TITLE_SHADOW } from "@/components/home/HeroBackground";
import { CategoryCarousel } from "@/components/home/CategoryCarousel";
import { SellBusinessCta } from "@/components/home/SellBusinessCta";
import { BusinessSection } from "@/components/business/BusinessSection";
import { BusinessPeekCarousel } from "@/components/business/BusinessPeekCarousel";
import { SoldStoryCard } from "@/components/business/SoldStoryCard";
import { CalculatorPromo } from "@/components/home/CalculatorPromo";
import { FaqSection } from "@/components/home/FaqSection";
import { BusinessMapSection } from "@/components/home/BusinessMapSection";
import { DreamAlertStrip } from "@/components/home/DreamAlertStrip";
import { Button } from "@/components/ui/Button";
import {
  getCategoryGroups,
  getCities,
  getFeaturedBusinesses,
  getRecentBusinesses,
  getRecentlySoldBusinesses,
  getSiteStats,
} from "@/lib/queries";
import { AboutOwnit } from "@/components/home/AboutOwnit";
import { FAQ_ITEMS } from "@/components/faq/faqItems";
import { faqJsonLd, siteJsonLd, webPageJsonLd } from "@/lib/seo/jsonLd";
import { JsonLd } from "@/components/seo/JsonLd";
import { CityLinks } from "@/components/seo/CityLinks";
import { RestaurantTypes } from "@/components/business/search/RestaurantTypes";
import { HomeGuides } from "@/components/guides/HomeGuides";
import { getLastListingUpdate } from "@/lib/seo/sitemapQueries";
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE, SITE_URL } from "@/lib/seo/site";
import { socialMetadata } from "@/lib/seo/social";

export const metadata: Metadata = {
  title: { absolute: DEFAULT_TITLE },
  description: DEFAULT_DESCRIPTION,
  alternates: { canonical: "/" },
  ...socialMetadata({ title: DEFAULT_TITLE, url: "/" }),
};

// Prerendered, and rebuilt when an admin approves or rejects a listing (moderation.ts)
// or a user's listings are deleted. This is the backstop for changes made outside the
// app (scripts, the database): they show up within 5 minutes.
export const revalidate = 300;

export default async function HomePage() {
  const [categoryGroups, cities, featured, recent, sold, lastUpdate, stats] = await Promise.all([
    getCategoryGroups(),
    getCities(),
    getFeaturedBusinesses(),
    getRecentBusinesses(20),
    getRecentlySoldBusinesses(),
    getLastListingUpdate(),
    getSiteStats(),
  ]);

  return (
    <>
      <JsonLd data={[...siteJsonLd(), webPageJsonLd({ url: SITE_URL, name: DEFAULT_TITLE, dateModified: lastUpdate }), faqJsonLd(FAQ_ITEMS)]} />
      {/* No overflow-hidden: the location picker's list must be able to drop below the hero */}
      {/* Phones: everything ~30% smaller so the first listings peek above the fold */}
      <section className="relative px-4 pb-10 pt-11 text-center text-white md:pb-28 md:pt-16">
        <HeroBackground />

        <div className="relative">
          <h1 className={`mx-auto max-w-3xl text-lg font-extrabold leading-tight ${HERO_TITLE_SHADOW} md:text-4xl`}>
            המקום למכור ולקנות עסקים בישראל<br />
            {/* "100% ללא תיווך" with an orange 100% and a centered, hand-drawn orange underline, 80% of the line wide */}
            <span className="relative mt-1 inline-block pb-2 text-2xl md:mt-2 md:pb-3 md:text-5xl">
              <span dir="ltr" className="text-brand-400">100%</span>{" "}ללא תיווך
              <HeroUnderline />
            </span>
          </h1>
          <p className="mx-auto mt-1.5 max-w-xl text-[11px] text-white/90 text-shadow-[0_1px_6px_rgb(0_0_0_/_45%)] md:mt-4 md:text-base">
            קונים עסק ישירות מהבעלים – בלי לשלם שקל למתווך
          </p>

          <div className="mx-auto mt-3.5 max-w-[17rem] md:mt-8 md:max-w-4xl">
            <SearchBar cities={cities} categoryGroups={categoryGroups} />
          </div>

          <p className="mx-auto mt-2 max-w-[17rem] text-[10px] text-white/70 md:mt-5 md:max-w-xl md:text-sm">
            ✓ כל העסקים המוצעים למכירה עוברים בדיקת עומק לביצוע אימות, ורק אז נכנסים למערכת
          </p>
        </div>
      </section>

      <SellBusinessCta />

      <BusinessSection
        title="עסקים נבחרים"
        subtitle="נבחרו במיוחד עבורכם"
        businesses={featured}
        emptyText="אין כרגע עסקים נבחרים"
        layout="single"
        phonePeek="quarter"
      />

      {/* Desktop: under "עסקים נבחרים" (owner's choice, 16.11). Phones get the row lower down instead */}
      <section className="hidden px-4 pb-8 pt-8 md:block">
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-4 text-lg font-bold text-slate-800">חיפוש לפי תחום</h2>
          <CategoryCarousel groups={categoryGroups} />
        </div>
      </section>

      <BusinessSection
        title="עסקים שנוספו לאחרונה"
        businesses={recent}
        emptyText="אין כרגע עסקים פעילים"
        layout="carousel"
        viewAllHref="/businesses"
        phonePeek="half"
      />

      {/* Phones: the category row sits here, under the newest listings (from md up it's under the hero) */}
      <section className="px-4 pb-6 md:hidden">
        <h2 className="mb-3 text-center text-lg font-bold text-slate-800">חיפוש לפי תחום</h2>
        <CategoryCarousel groups={categoryGroups} />
      </section>

      <BusinessMapSection />

      <DreamAlertStrip />

      {/* Sold businesses as success stories: how long they took to sell and the seller's own message */}
      {sold.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-8 md:py-10">
          <div className="mb-5">
            <h2 className="text-2xl font-extrabold text-slate-900">עסקים שנמכרו לאחרונה</h2>
            <p className="mt-1 text-sm text-slate-500">דוגמאות להצלחה — כאן זה עובד</p>
          </div>
          {/* Story cards are tall: narrower than the other rows (72% of a phone, 31% on desktop) */}
          <BusinessPeekCarousel label="עסקים שנמכרו לאחרונה" itemWidth="w-[72%] sm:w-[31%]">
            {sold.map((business) => (
              <SoldStoryCard key={business.id} business={business} />
            ))}
          </BusinessPeekCarousel>
        </section>
      )}

      <CalculatorPromo />

      {/* "לפי סוג עסק": the type pages (קיוסקים, פיצריות…) get a link from the home page */}
      <RestaurantTypes />
      <CityLinks />

      <section className="mx-auto max-w-4xl px-4 pb-8 text-center">
        <div className="rounded-3xl bg-navy-900 px-6 py-12 text-white">
          <h2 className="text-2xl font-extrabold">רוצה לקנות או למכור עסק?</h2>
          <p className="mx-auto mt-3 max-w-md text-balance text-white/70">
            מחפשים עסק או מוכרים אחד?<br />
            כאן מדברים ישירות – בלי מתווך באמצע
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link href="/add-business">
              <Button variant="primary">פרסום עסק למכירה</Button>
            </Link>
            <Link href="/register">
              <Button variant="outline" className="border-white text-white hover:bg-white/10">
                הרשמה כקונה
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <AboutOwnit stats={stats} />

      <FaqSection />

      <HomeGuides />
    </>
  );
}

// Two loose marker strokes, drawn right to left (RTL) so they also animate in that direction
const UNDERLINE_STROKES = [
  { d: "M195 5 C140 2.5 60 3.5 5 6.5", width: 3.5, delay: "200ms" },
  { d: "M185 12.5 C140 10.5 80 11 20 14", width: 2.8, delay: "650ms" },
];

/**
 * Hero underline: two hand-drawn strokes that draw themselves in on load, then a light
 * glint sweeps along them from right to left every few seconds.
 * The glint is a userSpace gradient band whose x1/x2 slide past the line (SMIL, so Safari moves it too);
 * it is hidden for users who prefer reduced motion, since SMIL ignores that setting.
 */
function HeroUnderline() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 200 16"
      className="absolute inset-x-[10%] bottom-0 w-[80%] translate-y-[40%] overflow-visible"
    >
      <defs>
        <linearGradient id="hero-underline-glint" gradientUnits="userSpaceOnUse" x1="200" y1="0" x2="260" y2="0">
          <stop offset="0" stopColor="#fff7ed" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff7ed" stopOpacity="0.95" />
          <stop offset="1" stopColor="#fff7ed" stopOpacity="0" />
          <animate attributeName="x1" values="200;-60;-60" keyTimes="0;0.6;1" dur="4s" begin="1.4s" repeatCount="indefinite" />
          <animate attributeName="x2" values="260;0;0" keyTimes="0;0.6;1" dur="4s" begin="1.4s" repeatCount="indefinite" />
        </linearGradient>
      </defs>
      {UNDERLINE_STROKES.map((s) => (
        <path
          key={s.d}
          d={s.d}
          pathLength={1}
          fill="none"
          stroke="var(--color-brand-400)"
          strokeWidth={s.width}
          strokeLinecap="round"
          strokeDasharray="1"
          className="motion-safe:animate-[underline-draw_700ms_ease-out_both]"
          style={{ animationDelay: s.delay }}
        />
      ))}
      <g className="motion-reduce:hidden">
        {UNDERLINE_STROKES.map((s) => (
          <path key={s.d} d={s.d} fill="none" stroke="url(#hero-underline-glint)" strokeWidth={s.width} strokeLinecap="round" />
        ))}
      </g>
    </svg>
  );
}

