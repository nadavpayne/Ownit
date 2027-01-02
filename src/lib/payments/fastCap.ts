import { SHOWCASE_FAST_ORDER } from "@/lib/listingTiers";
import { prisma } from "@/lib/prisma";

// Server code only (Prisma). מכירה מהירה is sold to at most FAST_PLAN_LIMIT listings at a time, so
// "עסקים נבחרים" (6 cards) stays exclusive (owner's decision, 2026-11-16). A slot is taken by a running
// paid package, by an order still waiting for payment, or by a live listing the owner put in "עסקים
// נבחרים" (the showcase list or the admin button): those places can't be sold,
// so the "places left" number on the plan card (owner's request, 2.1.2027) is true.

export const FAST_PLAN_LIMIT = 6;

// shortcut: an unpaid order holds its slot for a day (owner, 2.1.2027), then frees it; mark it failed in the admin to free it sooner
const PENDING_HOLD_DAYS = 1;

/** How many מכירה מהירה slots are taken now, not counting `exceptListingId` (the listing being paid for). */
export async function fastSlotsTaken(exceptListingId?: string): Promise<number> {
  const now = new Date();
  const holdFrom = new Date(now.getTime() - PENDING_HOLD_DAYS * 24 * 60 * 60 * 1000);
  return prisma.business.count({
    where: {
      status: { not: "REJECTED" },
      ...(exceptListingId ? { id: { not: exceptListingId } } : {}),
      OR: [
        { tier: "fast", billingStatus: "paid", planEndsAt: { gt: now } },
        { tier: "fast", billingStatus: "pending", updatedAt: { gt: holdFrom } },
        { status: "PUBLISHED", isFeatured: true },
        { status: "PUBLISHED", listingNumber: { in: SHOWCASE_FAST_ORDER } },
      ],
    },
  });
}

/** How many מכירה מהירה slots can still be bought (0 when full). */
export async function fastSlotsLeft(exceptListingId?: string): Promise<number> {
  return Math.max(0, FAST_PLAN_LIMIT - (await fastSlotsTaken(exceptListingId)));
}

/** True when no מכירה מהירה slot is free. */
export async function isFastFull(exceptListingId?: string): Promise<boolean> {
  return (await fastSlotsLeft(exceptListingId)) === 0;
}

export const FAST_FULL_MESSAGE = "כל המקומות בחבילת מכירה מהירה תפוסים כרגע. אפשר לבחור בחבילה אחרת.";
