"use server";

import bcrypt from "bcryptjs";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteUserAndData } from "@/lib/deleteUser";
import { HOUR, isRateLimited } from "@/lib/rateLimit";

export type DeleteAccountResult = { success: true } | { success: false; error: string };

/**
 * "Delete my account" (the right to be forgotten); what gets removed is in
 * deleteUserAndData. The caller signs the user out afterwards.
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
    select: { role: true, passwordHash: true },
  });
  if (!user) return { success: false, error: "החשבון לא נמצא" };
  if (user.role === "ADMIN") {
    return { success: false, error: "חשבון ניהול לא נמחק מכאן, כדי שהאתר לא יישאר בלי מנהל." };
  }

  const password = String(formData.get("password") ?? "");
  if (!password || !(await bcrypt.compare(password, user.passwordHash))) {
    return { success: false, error: "הסיסמה שגויה" };
  }

  await deleteUserAndData(userId);

  return { success: true };
}
