import Link from "next/link";
import Image from "next/image";
import { SearchBar } from "@/components/home/SearchBar";
import { CategoryCarousel } from "@/components/home/CategoryCarousel";
import { BusinessSection } from "@/components/business/BusinessSection";
import { CalculatorPromo } from "@/components/home/CalculatorPromo";
import { FaqSection } from "@/components/home/FaqSection";
import { Button } from "@/components/ui/Button";
import {
  getCategoryGroups,
  getCities,
  getFeaturedBusinesses,
  getRecentBusinesses,
  getRecentlySoldBusinesses,
} from "@/lib/queries";

export default async function HomePage() {
  const [categoryGroups, cities, featured, recent, sold] = await Promise.all([
    getCategoryGroups(),
    getCities(),
    getFeaturedBusinesses(),
    getRecentBusinesses(20),
    getRecentlySoldBusinesses(),
  ]);

  return (
    <>
      {/* No overflow-hidden: the location picker's list must be able to drop below the hero */}
      <section className="relative px-4 pb-14 pt-16 text-center text-white md:pb-28">
        <Image
          src="/images/hero-mall.png"
          alt=""
          fill
          priority
          className="object-cover"
          sizes="100vw"
        />
        <div className="a11y-image-overlay absolute inset-0 bg-gradient-to-b from-navy-900/55 via-navy-900/40 to-navy-900/35" />

        <div className="relative">
          <h1 className="mx-auto max-w-3xl text-[26px] font-extrabold leading-tight text-shadow-[0_2px_10px_rgb(0_0_0_/_45%)] md:text-4xl">
            המקום למכור ולקנות עסקים בישראל
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm text-white/90 text-shadow-[0_1px_6px_rgb(0_0_0_/_45%)] md:mt-4 md:text-base">
            קונים עסק ישירות מהבעלים – בלי לשלם שקל למתווך
          </p>

          <div className="mx-auto mt-5 max-w-4xl md:mt-8">
            <SearchBar cities={cities} categoryGroups={categoryGroups} />
          </div>

          <p className="mx-auto mt-3 max-w-xl text-xs text-white/70 md:mt-5 md:text-sm">
            ✓ כל העסקים המוצעים למכירה עוברים בדיקת עומק לביצוע אימות, ורק אז נכנסים למערכת
          </p>
        </div>
      </section>

      <section className="px-4 pb-2 pt-8 md:pb-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-4 text-lg font-bold text-slate-800">חיפוש לפי תחום</h2>
          <CategoryCarousel groups={categoryGroups} />
        </div>
      </section>

      <BusinessSection
        title="עסקים נבחרים"
        subtitle="נבחרו במיוחד עבורכם"
        businesses={featured}
        emptyText="אין כרגע עסקים נבחרים"
        layout="single"
      />

      <BusinessSection
        title="עסקים שנוספו לאחרונה"
        businesses={recent}
        emptyText="אין כרגע עסקים פעילים"
        layout="carousel"
        viewAllHref="/businesses"
      />

      <BusinessSection
        title="עסקים שנמכרו לאחרונה"
        subtitle="דוגמאות להצלחה — כאן זה עובד"
        businesses={sold}
        emptyText="עדיין אין עסקים שנמכרו"
      />

      <CalculatorPromo />

      <section className="mx-auto max-w-4xl px-4 py-16 text-center">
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

      <FaqSection />
    </>
  );
}
