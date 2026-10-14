"use server";

import bcrypt from "bcryptjs";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteImages } from "@/lib/storage";
import { deleteVerificationDocuments } from "@/lib/privateStorage";
import { HOUR, isRateLimited } from "@/lib/rateLimit";

export type DeleteAccountResult = { success: true } | { success: false; error: string };

/**
 * "Delete my account" (the right to be forgotten). Removes the user, their
 * listings with all photos and verification documents, favorites and saved
 * searches. Inquiries they sent stay in the admin's lead history, but with the
 * name, phone, email and message wiped. The caller signs the user out afterwards.
 */
export async function deleteAccount(formData: FormData): Promise<DeleteAccountResult> {
  const session = await auth();
  if (!session?.user) return { success: false, error: "יש להתחבר מחדש כדי למחוק את החשבון" };
  const userId = session.user.id;

  if (await isRateLimited(`delete-account:${userId}`, 5, HOUR)) {
    return { success: false, error: "יותר מדי ניסיונות. אפשר לנסות שוב בעוד שעה." };
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      role: true,
      passwordHash: true,
      businesses: {
        select: {
          mainImageUrl: true,
          images: { select: { url: true } },
          verificationDocuments: { select: { fileUrl: true } },
        },
      },
    },
  });
  if (!user) return { success: false, error: "החשבון לא נמצא" };
  if (user.role === "ADMIN") {
    return { success: false, error: "חשבון ניהול לא נמחק מכאן, כדי שהאתר לא יישאר בלי מנהל." };
  }

  const password = String(formData.get("password") ?? "");
  if (!password || !(await bcrypt.compare(password, user.passwordHash))) {
    return { success: false, error: "הסיסמה שגויה" };
  }

  const imageUrls = user.businesses.flatMap((b) => [b.mainImageUrl, ...b.images.map((i) => i.url)]).filter((u): u is string => !!u);
  const documentKeys = user.businesses.flatMap((b) => b.verificationDocuments.map((d) => d.fileUrl));

  await prisma.$transaction([
    // Listing children (photos, financials, documents, favorites, views) cascade
    prisma.business.deleteMany({ where: { sellerId: userId } }),
    prisma.lead.updateMany({
      where: { userId },
      data: { fullName: "משתמש שמחק את החשבון", phone: "", email: "", message: null, userAgent: null, userId: null },
    }),
    prisma.contactMessage.deleteMany({ where: { userId } }),
    // Favorites, saved searches and email tokens cascade
    prisma.user.delete({ where: { id: userId } }),
  ]);

  // Files last: if the database step failed, nothing has been lost
  await Promise.all([deleteImages(imageUrls), deleteVerificationDocuments(documentKeys)]);

  return { success: true };
}
