import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { WEEKLY_VIEWS } from "@/lib/siteTraffic";
import { getVisitorsLast24h } from "@/lib/cloudflareVisitors";

/**
 * The invitation to list a business, right under the hero, with live traffic as proof: unique visitors in the
 * last 24 hours from Cloudflare (refreshed every 5 minutes), or last week's page views if Cloudflare isn't reachable.
 * A card on phones, a strip from md up.
 */
export async function SellBusinessCta() {
  const visitors = await getVisitorsLast24h();
  return (
    // Negative margin: pulls in the next section's own top padding, for an even gap either side
    <section className="-mb-3 px-4 pt-5 md:mx-auto md:mb-0 md:max-w-6xl md:pt-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:flex md:items-center md:justify-between md:gap-8 md:px-8">
        <div>
        <h2 className="text-lg font-bold text-slate-800 md:text-xl">מוכרים עסק?</h2>
        {/* Exactly two lines, never wrapping: the font shrinks a little on narrow phones (about 12px at 360px wide) */}
        <div className="mt-2 space-y-1 whitespace-nowrap text-[clamp(10px,3.3vw,15px)] text-slate-600 md:text-base">
          <p className="flex items-center gap-2">
            <LiveDot />
            <span>
              {visitors ? (
                <>
                  <strong className="font-bold text-navy-900">{visitors.toLocaleString("en-US")}</strong> מבקרים באתר ב-24 השעות האחרונות
                </>
              ) : (
                <>
                  <strong className="font-bold text-navy-900">{WEEKLY_VIEWS.toLocaleString("en-US")}</strong> צפיות של מבקרים מתעניינים בשבוע האחרון
                </>
              )}
            </span>
          </p>
          <p>הציגו את העסק לקונים רציניים&nbsp;– בלי עמלת תיווך</p>
        </div>
        </div>
        <Link href="/add-business" className="mt-4 block md:mt-0 md:shrink-0">
          <Button className="w-full md:w-auto md:px-8">פרסום עסק למכירה</Button>
        </Link>
      </div>
    </section>
  );
}

/** A small green dot that gently pulses, like a "live" indicator; still for visitors who prefer reduced motion. */
function LiveDot() {
  return (
    <span aria-hidden="true" className="relative flex h-2.5 w-2.5 shrink-0">
      <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 motion-safe:animate-ping" />
      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
    </span>
  );
}
