"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parsePriceRange } from "@/lib/priceRanges";

export type ActionResult = { success: true } | { success: false; error: string };

export async function saveSearch(formData: FormData): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user) {
    return { success: false, error: "יש להתחבר כדי לשמור חיפוש" };
  }

  const cityId = String(formData.get("cityId") || "") || undefined;
  const categoryId = String(formData.get("categoryId") || "") || undefined;
  const groupId = String(formData.get("groupId") || "") || undefined;
  const type = String(formData.get("type") || "") || undefined;
  const { minPrice, maxPrice } = parsePriceRange(String(formData.get("priceRange") || "") || undefined);

  await prisma.savedSearch.create({
    data: {
      userId: session.user.id,
      cityId,
      categoryId,
      groupId,
      type: type as "SALE" | "PARTNERSHIP" | "FRANCHISE" | "RENT" | undefined,
      minPrice,
      maxPrice,
    },
  });

  revalidatePath("/saved-searches");
  return { success: true };
}

export async function deleteSavedSearch(id: string): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user) {
    return { success: false, error: "יש להתחבר" };
  }

  const search = await prisma.savedSearch.findUnique({ where: { id } });
  if (!search || search.userId !== session.user.id) {
    return { success: false, error: "חיפוש לא נמצא" };
  }

  await prisma.savedSearch.delete({ where: { id } });
  revalidatePath("/saved-searches");
  return { success: true };
}
