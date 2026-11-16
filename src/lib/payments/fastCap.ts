import { prisma } from "@/lib/prisma";

// Server code only (Prisma). מכירה מהירה is sold to at most FAST_PLAN_LIMIT listings at a time, so
// "עסקים נבחרים" (6 cards) stays exclusive (owner's decision, 2026-11-16). A slot is taken by a running
// paid package, or by an order still waiting for payment. The showcase listings don't take one: they
// only fill places paying listings leave free.

export const FAST_PLAN_LIMIT = 6;

// shortcut: an unpaid order holds its slot for 14 days, then frees it; mark it failed in the admin to free it sooner
const PENDING_HOLD_DAYS = 14;

/** How many מכירה מהירה slots are taken now, not counting `exceptListingId` (the listing being paid for). */
export async function fastSlotsTaken(exceptListingId?: string): Promise<number> {
  const now = new Date();
  const holdFrom = new Date(now.getTime() - PENDING_HOLD_DAYS * 24 * 60 * 60 * 1000);
  return prisma.business.count({
    where: {
      tier: "fast",
      status: { not: "REJECTED" },
      ...(exceptListingId ? { id: { not: exceptListingId } } : {}),
      OR: [
        { billingStatus: "paid", planEndsAt: { gt: now } },
        { billingStatus: "pending", updatedAt: { gt: holdFrom } },
      ],
    },
  });
}

/** True when no מכירה מהירה slot is free. */
export async function isFastFull(exceptListingId?: string): Promise<boolean> {
  return (await fastSlotsTaken(exceptListingId)) >= FAST_PLAN_LIMIT;
}

export const FAST_FULL_MESSAGE = "כל המקומות בחבילת מכירה מהירה תפוסים כרגע. אפשר לבחור בחבילה אחרת.";
