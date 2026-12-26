"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { auth } from "@/lib/auth";
import { adminEmail, sendEmail } from "@/lib/email";
import { sellerListingApprovedEmail } from "@/lib/listingEmails";
import { prisma } from "@/lib/prisma";
import { notifyMatchingSavedSearches } from "@/lib/savedSearchAlerts";
import { notifyIndexNow } from "@/lib/indexNow";

export type ActionResult = { success: true } | { success: false; error: string };

/**
 * `verified`: the "מחזור מאומת" badge decision, required when approving a
 * listing that came with verification documents and ignored otherwise.
 */
export async function moderateBusiness(
  businessId: string,
  decision: "approve" | "reject",
  verified?: boolean
): Promise<ActionResult> {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return { success: false, error: "פעולה זו מיועדת למנהלים בלבד" };
  }

  const previous = await prisma.business.findUnique({
    where: { id: businessId },
    select: { status: true, billingStatus: true, _count: { select: { verificationDocuments: true } } },
  });
  if (!previous) return { success: false, error: "העסק לא נמצא" };
  // A listing bought through the wizard goes live only once paid (legacy_free listings never pay)
  if (decision === "approve" && (previous.billingStatus === "pending" || previous.billingStatus === "failed")) {
    return { success: false, error: "המודעה עוד לא שולמה, ואי אפשר לפרסם אותה" };
  }

  const hasDocuments = previous._count.verificationDocuments > 0;
  if (decision === "approve" && hasDocuments && verified === undefined) {
    return { success: false, error: "יש להחליט אם להעניק תג מחזור מאומת" };
  }

  const business = await prisma.business.update({
    where: { id: businessId },
    data: {
      status: decision === "approve" ? "PUBLISHED" : "REJECTED",
      // Rejecting can take a live or sold listing off the site; approved again, it's a live one
      soldAt: null,
      ...(decision === "approve" && hasDocuments ? { verificationStatus: verified ? "VERIFIED" : "REJECTED" } : {}),
    },
    select: {
      id: true,
      title: true,
      price: true,
      cityId: true,
      categoryId: true,
      type: true,
      listingNumber: true, category: { select: { groupId: true, slug: true } },
      city: { select: { name: true } },
      seller: { select: { fullName: true, email: true } },
    },
  });

  // Approved: the page goes live. Rejected: a live page may come down. Either way, tell the engines.
  notifyIndexNow(businessId);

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

  revalidatePath("/businesses/[id]", "page");
  // The home page is prerendered: rebuild its "עסקים שנוספו לאחרונה" / featured lists
  revalidatePath("/");
  return { success: true };
}

/** Gives or removes the "מחזור מאומת" badge, at any stage, for a listing that has verification documents. */
export async function setVerificationBadge(businessId: string, verified: boolean): Promise<ActionResult> {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return { success: false, error: "פעולה זו מיועדת למנהלים בלבד" };
  }

  const business = await prisma.business.findUnique({
    where: { id: businessId },
    select: { _count: { select: { verificationDocuments: true } } },
  });
  if (!business) return { success: false, error: "העסק לא נמצא" };
  if (business._count.verificationDocuments === 0) {
    return { success: false, error: "לא הועלו מסמכים לאימות מחזור לעסק הזה" };
  }

  await prisma.business.update({
    where: { id: businessId },
    data: { verificationStatus: verified ? "VERIFIED" : "REJECTED" },
  });

  revalidatePath("/businesses/[id]", "page");
  revalidatePath("/businesses");
  revalidatePath("/");
  return { success: true };
}

/** Adds a published listing to "עסקים נבחרים" on the home page, or takes it out. */
export async function setFeatured(businessId: string, featured: boolean): Promise<ActionResult> {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return { success: false, error: "פעולה זו מיועדת למנהלים בלבד" };
  }

  const business = await prisma.business.findUnique({ where: { id: businessId }, select: { status: true } });
  if (!business) return { success: false, error: "העסק לא נמצא" };
  // The home page only features live listings
  if (featured && business.status !== "PUBLISHED") {
    return { success: false, error: "רק עסק שמפורסם באתר יכול להיות עסק נבחר" };
  }

  await prisma.business.update({ where: { id: businessId }, data: { isFeatured: featured, featuredAt: featured ? new Date() : null } });

  revalidatePath("/businesses/[id]", "page");
  revalidatePath("/businesses");
  revalidatePath("/");
  return { success: true };
}
