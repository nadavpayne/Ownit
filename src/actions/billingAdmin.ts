"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { markCheckoutPaid } from "@/lib/payments/checkout";
import type { ActionResult } from "@/actions/moderation";

/**
 * Admin: the payment for a listing's package was collected outside the site (phone, Bit),
 * so its 120 days start now and it may be approved. Only for an order that is waiting.
 */
export async function markListingPaid(businessId: string): Promise<ActionResult> {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return { success: false, error: "פעולה זו מיועדת למנהלים בלבד" };

  const listing = await prisma.business.findUnique({ where: { id: businessId }, select: { billingStatus: true } });
  if (!listing) return { success: false, error: "העסק לא נמצא" };
  if (listing.billingStatus !== "pending" && listing.billingStatus !== "failed") {
    return { success: false, error: "אין למודעה הזו הזמנה שממתינה לתשלום" };
  }

  await markCheckoutPaid(businessId);
  revalidatePath("/businesses/[id]", "page");
  return { success: true };
}
