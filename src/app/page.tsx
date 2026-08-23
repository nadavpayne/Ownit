import Link from "next/link";
import { SearchBar } from "@/components/home/SearchBar";
import { CategoryCarousel } from "@/components/home/CategoryCarousel";
import { BusinessSection } from "@/components/business/BusinessSection";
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
    getRecentBusinesses(),
    getRecentlySoldBusinesses(),
  ]);

  return (
    <>
      <section className="bg-gradient-to-b from-brand-900 to-brand-700 px-4 pb-24 pt-16 text-center text-white">
        <h1 className="mx-auto max-w-3xl text-3xl font-extrabold leading-tight md:text-4xl">
          המקום למכור ולקנות עסקים בישראל
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-brand-100">
          אלפי קונים ומוכרים כבר מצאו כאן את העסק הבא שלהם
        </p>

        <div className="mx-auto mt-8 max-w-4xl">
          <SearchBar cities={cities} categoryGroups={categoryGroups} />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8">
        <h2 className="mb-4 text-lg font-bold text-slate-800">חיפוש לפי תחום</h2>
        <CategoryCarousel groups={categoryGroups} />
      </section>

      <BusinessSection
        title="עסקים נבחרים"
        subtitle="נבחרו במיוחד עבורכם"
        businesses={featured}
        emptyText="אין כרגע עסקים נבחרים"
      />

      <BusinessSection
        title="עסקים שנוספו לאחרונה"
        businesses={recent}
        emptyText="אין כרגע עסקים פעילים"
      />

      <BusinessSection
        title="עסקים שנמכרו לאחרונה"
        subtitle="דוגמאות להצלחה — כאן זה עובד"
        businesses={sold}
        emptyText="עדיין אין עסקים שנמכרו"
      />

      <section className="mx-auto max-w-4xl px-4 py-16 text-center">
        <div className="rounded-3xl bg-slate-900 px-6 py-12 text-white">
          <h2 className="text-2xl font-extrabold">רוצה לקנות או למכור עסק?</h2>
          <p className="mx-auto mt-3 max-w-md text-slate-300">
            הצטרפו אלינו והגיעו לעשרות קונים ומוכרים רלוונטיים בכל שבוע
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link href="/add-business">
              <Button variant="secondary">פרסום עסק למכירה</Button>
            </Link>
            <Link href="/register">
              <Button variant="outline" className="border-white text-white hover:bg-white/10">
                הרשמה כקונה
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
