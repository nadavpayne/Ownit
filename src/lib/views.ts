import { prisma } from "@/lib/prisma";

export type ViewCounts = { today: number; month: number };

/** Adds one to a listing's lifetime views. Raw SQL so updatedAt, the listing's real last change, stays put. */
export async function incrementViewCount(businessId: string) {
  await prisma.$executeRaw`UPDATE "Business" SET "viewCount" = "viewCount" + 1 WHERE "id" = ${businessId}`;
}

// Days and months follow Israel time, so "today" resets at midnight here and
// "this month" on the 1st — not at UTC midnight.
export function israelDate(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now); // yyyy-mm-dd
}

/** A value for a @db.Date column holding the given yyyy-mm-dd */
const asDay = (ymd: string) => new Date(`${ymd}T00:00:00Z`);

export function todayInIsrael(): Date {
  return asDay(israelDate());
}

/** Distinct visitors per day, summed: today's, and since the 1st of this month. */
export async function getBusinessViewCounts(businessId: string): Promise<ViewCounts> {
  const today = israelDate();
  const monthStart = `${today.slice(0, 8)}01`;
  const [todayCount, monthCount] = await Promise.all([
    prisma.businessView.count({ where: { businessId, day: asDay(today) } }),
    prisma.businessView.count({ where: { businessId, day: { gte: asDay(monthStart) } } }),
  ]);
  return { today: todayCount, month: monthCount };
}
