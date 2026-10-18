"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { auth } from "@/lib/auth";
import { adminEmail, sendEmail } from "@/lib/email";
import { sellerListingApprovedEmail } from "@/lib/listingEmails";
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

  const previous = await prisma.business.findUnique({ where: { id: businessId }, select: { status: true } });
  if (!previous) return { success: false, error: "העסק לא נמצא" };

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
      seller: { select: { fullName: true, email: true } },
    },
  });

  if (decision === "approve") {
    await notifyMatchingSavedSearches(business);

    // Tell the owner their listing is live — only on the first approval, not when re-approving
    if (previous.status !== "PUBLISHED") {
      after(async () => {
        const { subject, html } = sellerListingApprovedEmail(business);
        const admin = adminEmail();
        await sendEmail(business.seller.email, subject, html, admin ? { replyTo: admin } : {});
      });
    }
  }

  revalidatePath(`/businesses/${businessId}`);
  // The home page is prerendered: rebuild its "עסקים שנוספו לאחרונה" / featured lists
  revalidatePath("/");
  return { success: true };
}
