import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { deleteImages } from "@/lib/storage";
import { deleteVerificationDocuments } from "@/lib/privateStorage";

/**
 * Permanently removes a user (self-service "delete my account" and the admin
 * users screen): their listings with all photos and verification documents,
 * favorites, saved searches and tokens. Inquiries they sent stay in the admin's
 * lead history with the name, phone, email and message wiped. Returns false if
 * the user doesn't exist.
 */
export async function deleteUserAndData(userId: string): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      businesses: {
        select: {
          mainImageUrl: true,
          images: { select: { url: true } },
          verificationDocuments: { select: { fileUrl: true } },
        },
      },
    },
  });
  if (!user) return false;

  const imageUrls = user.businesses.flatMap((b) => [b.mainImageUrl, ...b.images.map((i) => i.url)]).filter((u): u is string => !!u);
  const documentKeys = user.businesses.flatMap((b) => b.verificationDocuments.map((d) => d.fileUrl));

  await prisma.$transaction([
    // Listing children (photos, financials, documents, favorites, views) cascade
    prisma.business.deleteMany({ where: { sellerId: userId } }),
    prisma.lead.updateMany({
      where: { userId },
      data: { fullName: "משתמש שנמחק", phone: "", email: "", message: null, userAgent: null, userId: null },
    }),
    prisma.contactMessage.deleteMany({ where: { userId } }),
    // Favorites, saved searches and email / password tokens cascade
    prisma.user.delete({ where: { id: userId } }),
  ]);

  // The prerendered home page may be listing some of them
  if (user.businesses.length > 0) revalidatePath("/");

  // Files last: if the database step failed, nothing has been lost
  await Promise.all([deleteImages(imageUrls), deleteVerificationDocuments(documentKeys)]);
  return true;
}
