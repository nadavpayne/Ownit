"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type ActionResult = { success: true } | { success: false; error: string };

export async function toggleFavorite(businessId: string): Promise<ActionResult & { favorited?: boolean }> {
  const session = await auth();
  if (!session?.user) {
    return { success: false, error: "יש להתחבר כדי לשמור למועדפים" };
  }

  const existing = await prisma.favorite.findUnique({
    where: { userId_businessId: { userId: session.user.id, businessId } },
  });

  if (existing) {
    await prisma.favorite.delete({ where: { id: existing.id } });
    revalidatePath(`/businesses/${businessId}`);
    return { success: true, favorited: false };
  }

  await prisma.favorite.create({ data: { userId: session.user.id, businessId } });
  revalidatePath(`/businesses/${businessId}`);
  return { success: true, favorited: true };
}

export async function sendContactMessage(
  businessId: string,
  formData: FormData
): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user) {
    return { success: false, error: "יש להתחבר כדי ליצור קשר עם המוכר" };
  }

  const message = String(formData.get("message") || "").trim();
  if (message.length < 5) {
    return { success: false, error: "יש לכתוב הודעה" };
  }

  await prisma.contactMessage.create({
    data: {
      name: session.user.name ?? "",
      email: session.user.email ?? "",
      message,
      businessId,
      userId: session.user.id,
    },
  });

  return { success: true };
}
