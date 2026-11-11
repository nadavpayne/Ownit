import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { MONTHLY_VISITORS } from "@/lib/siteTraffic";

/** Phones' invitation to list a business, right under the hero, with the site's monthly visitors as proof. */
export function SellBusinessCta() {
  return (
    // Negative margin: pulls in the next section's own top padding, for an even gap either side
    <section className="-mb-3 px-4 pt-5 md:hidden">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold text-slate-800">מוכרים עסק?</h2>
        <p className="mt-2 text-balance text-sm leading-relaxed text-slate-600">
          מעל <strong className="font-bold text-navy-900">{MONTHLY_VISITORS.toLocaleString("en-US")} מבקרים</strong> בחודש
          באתר. הציגו את העסק לקונים רציניים&nbsp;– בלי לשלם עמלת תיווך
        </p>
        <Link href="/add-business" className="mt-4 block">
          <Button className="w-full">פרסום עסק למכירה</Button>
        </Link>
      </div>
    </section>
  );
}
