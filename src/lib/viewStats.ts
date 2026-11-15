import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { israelDate } from "@/lib/views";
import { getListingPath } from "@/lib/seo/slugs";

// Listing views for the admin "צפיות" page, from BusinessView (one row per visitor, listing and day,
// counted for every visitor whether or not they accepted cookies). Left out: the scheduled health
// check's own visit and admins' visits, so the numbers are real visitors.

const REAL_VISITORS = Prisma.sql`"visitorId" NOT LIKE 'qa-agent:%'
  AND "visitorId" NOT IN (SELECT 'user:' || "id" FROM "User" WHERE "role" = 'ADMIN')`;

export type DayStat = { day: string; views: number; visitors: number };
export type TopListing = { id: string; title: string; listingNumber: number; path: string; views: number };
export type ViewTotals = { views: number; visitors: number; signedIn: number };

/** yyyy-mm-dd of the day `daysAgo` days before today, Israel time. */
function dayStart(daysAgo: number): string {
  const today = new Date(`${israelDate()}T00:00:00Z`);
  return new Date(today.getTime() - daysAgo * 86_400_000).toISOString().slice(0, 10);
}

/** Views and distinct visitors for each of the last `days` days, oldest first; days without views are 0. */
export async function getDailyViews(days = 30): Promise<DayStat[]> {
  const from = dayStart(days - 1);
  const rows = await prisma.$queryRaw<DayStat[]>`
    SELECT to_char("day", 'YYYY-MM-DD') AS "day", COUNT(*)::int AS "views", COUNT(DISTINCT "visitorId")::int AS "visitors"
    FROM "BusinessView"
    WHERE "day" >= ${from}::date AND ${REAL_VISITORS}
    GROUP BY "day"`;
  const byDay = new Map(rows.map((r) => [r.day, r]));
  return Array.from({ length: days }, (_, i) => {
    const day = dayStart(days - 1 - i);
    return byDay.get(day) ?? { day, views: 0, visitors: 0 };
  });
}

/** Listing views and distinct visitors since `days` days ago (today included); signedIn = visitors with an account. */
export async function getViewTotals(days: number): Promise<ViewTotals> {
  const [row] = await prisma.$queryRaw<ViewTotals[]>`
    SELECT COUNT(*)::int AS "views", COUNT(DISTINCT "visitorId")::int AS "visitors",
      COUNT(DISTINCT "visitorId") FILTER (WHERE "visitorId" LIKE 'user:%')::int AS "signedIn"
    FROM "BusinessView"
    WHERE "day" >= ${dayStart(days - 1)}::date AND ${REAL_VISITORS}`;
  return row;
}

/** The most-viewed listings over the last `days` days (today included). */
export async function getTopListings(days: number, limit = 10): Promise<TopListing[]> {
  const rows = await prisma.$queryRaw<{ businessId: string; views: number }[]>`
    SELECT "businessId", COUNT(*)::int AS "views"
    FROM "BusinessView"
    WHERE "day" >= ${dayStart(days - 1)}::date AND ${REAL_VISITORS}
    GROUP BY "businessId"
    ORDER BY "views" DESC
    LIMIT ${limit}`;
  const listings = await prisma.business.findMany({
    where: { id: { in: rows.map((r) => r.businessId) } },
    select: { id: true, title: true, listingNumber: true, category: { select: { slug: true } }, city: { select: { name: true } } },
  });
  const byId = new Map(listings.map((l) => [l.id, l]));
  return rows.flatMap((r) => {
    const l = byId.get(r.businessId);
    return l ? [{ id: l.id, title: l.title, listingNumber: l.listingNumber, path: getListingPath(l), views: r.views }] : [];
  });
}
