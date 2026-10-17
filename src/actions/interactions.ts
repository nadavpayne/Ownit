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
    revalidatePath("/favorites");
    return { success: true, favorited: false };
  }

  await prisma.favorite.create({ data: { userId: session.user.id, businessId } });
  revalidatePath(`/businesses/${businessId}`);
  revalidatePath("/favorites");
  return { success: true, favorited: true };
}
