"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notifyMatchingSavedSearches } from "@/lib/savedSearchAlerts";

export type ActionResult = { success: true } | { success: false; error: string };

export async function moderateBusiness(
  businessId: string,
  decision: "approve" | "reject"
): Promise<ActionResult> {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return { success: false, error: "פעולה זו מיועדת למנהלים בלבד" };
  }

  const business = await prisma.business.update({
    where: { id: businessId },
    data: { status: decision === "approve" ? "PUBLISHED" : "REJECTED" },
    select: {
      id: true,
      title: true,
      price: true,
      cityId: true,
      categoryId: true,
      type: true,
      category: { select: { groupId: true } },
    },
  });

  if (decision === "approve") {
    await notifyMatchingSavedSearches(business);
  }

  revalidatePath(`/businesses/${businessId}`);
  return { success: true };
}
