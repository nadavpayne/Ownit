import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { MONTHLY_VISITORS } from "@/lib/siteTraffic";

/** The invitation to list a business, right under the hero, with the site's monthly visitors as proof: a card on phones, a strip from md up. */
export function SellBusinessCta() {
  return (
    // Negative margin: pulls in the next section's own top padding, for an even gap either side
    <section className="-mb-3 px-4 pt-5 md:mx-auto md:mb-0 md:max-w-6xl md:pt-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:flex md:items-center md:justify-between md:gap-8 md:px-8">
        <div>
        <h2 className="text-lg font-bold text-slate-800 md:text-xl">מוכרים עסק?</h2>
        <p className="mt-2 text-balance text-sm leading-relaxed text-slate-600 md:text-base">
          מעל <strong className="font-bold text-navy-900">{MONTHLY_VISITORS.toLocaleString("en-US")} מבקרים</strong> בחודש
          באתר. הציגו את העסק לקונים רציניים&nbsp;– בלי לשלם עמלת תיווך
        </p>
        </div>
        <Link href="/add-business" className="mt-4 block md:mt-0 md:shrink-0">
          <Button className="w-full md:w-auto md:px-8">פרסום עסק למכירה</Button>
        </Link>
      </div>
    </section>
  );
}
