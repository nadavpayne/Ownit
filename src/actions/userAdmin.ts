"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteUserAndData } from "@/lib/deleteUser";

export type AdminDeleteUserResult = { success: true } | { success: false; error: string };

/** "מחיקה" on /admin/users. Admin accounts (including your own) can't be deleted here. */
export async function adminDeleteUser(userId: string): Promise<AdminDeleteUserResult> {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return { success: false, error: "אין הרשאה" };

  const user = await prisma.user.findUnique({ where: { id: String(userId) }, select: { id: true, role: true } });
  if (!user) return { success: false, error: "המשתמש כבר לא קיים" };
  if (user.role === "ADMIN") return { success: false, error: "אי אפשר למחוק חשבון מנהל מכאן" };

  await deleteUserAndData(user.id);
  revalidatePath("/admin/users");
  return { success: true };
}
