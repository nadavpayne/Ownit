"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** The ids of the businesses the signed-in user saved; empty when signed out. Feeds the card hearts. */
export async function getMyFavoriteIds(): Promise<string[]> {
  const session = await auth();
  if (!session?.user) return [];
  const rows = await prisma.favorite.findMany({ where: { userId: session.user.id }, select: { businessId: true } });
  return rows.map((r) => r.businessId);
}
