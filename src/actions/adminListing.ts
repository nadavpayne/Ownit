"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notifyIndexNow } from "@/lib/indexNow";
import { ADMIN_STATUS_OPTIONS } from "@/lib/validations/business";
import { cleanSoldMessage } from "@/lib/soldStory";

export type AdminListingResult = { success: true } | { success: false; error: string };

type QuickStatus = (typeof ADMIN_STATUS_OPTIONS)[number]["value"];

/**
 * The admin's quick status switch on a listing page: live / sold / taken off the
 * site. A listing still awaiting approval goes through the approval buttons instead.
 */
export async function setListingStatus(businessId: string, status: QuickStatus): Promise<AdminListingResult> {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return { success: false, error: "פעולה זו מיועדת למנהלים בלבד" };
  if (!ADMIN_STATUS_OPTIONS.some((o) => o.value === status)) return { success: false, error: "סטטוס לא תקין" };

  const current = await prisma.business.findUnique({ where: { id: businessId }, select: { status: true, soldAt: true } });
  if (!current) return { success: false, error: "המודעה לא נמצאה" };
  if (current.status === "PENDING") {
    return { success: false, error: "מודעה שממתינה לאישור מאשרים או דוחים בכפתורים בראש העמוד" };
  }

  await prisma.business.update({
    where: { id: businessId },
    data: { status, soldAt: status === "SOLD" ? (current.soldAt ?? new Date()) : null },
    select: { id: true },
  });

  notifyIndexNow(businessId);
  revalidatePath("/businesses/[id]", "page");
  revalidatePath("/businesses");
  revalidatePath("/my-businesses");
  revalidatePath("/");
  return { success: true };
}

/**
 * The admin adds (or clears, with empty text) the seller's message on a sold listing: their own
 * words from WhatsApp, pasted exactly with their OK, and the time they sent it. It shows on the
 * sold card on the home page.
 */
export async function setSoldMessage(businessId: string, text: string, sentAt: string): Promise<AdminListingResult> {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return { success: false, error: "פעולה זו מיועדת למנהלים בלבד" };
  const cleaned = cleanSoldMessage(text);
  if (!cleaned.ok) return { success: false, error: cleaned.error };
  const at = cleaned.text ? new Date(sentAt) : null;
  if (at && Number.isNaN(at.getTime())) return { success: false, error: "שעת ההודעה לא תקינה" };

  const current = await prisma.business.findUnique({ where: { id: businessId }, select: { status: true } });
  if (!current) return { success: false, error: "המודעה לא נמצאה" };
  if (current.status !== "SOLD") return { success: false, error: "אפשר להוסיף הודעה רק לעסק שסומן כנמכר" };

  await prisma.business.update({
    where: { id: businessId },
    data: { soldMessage: cleaned.text, soldMessageAt: at },
    select: { id: true },
  });
  revalidatePath("/businesses/[id]", "page");
  revalidatePath("/");
  return { success: true };
}
