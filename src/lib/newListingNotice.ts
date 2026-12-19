import { prisma } from "@/lib/prisma";
import { adminEmail, sendEmail } from "@/lib/email";
import { adminNewListingEmail } from "@/lib/adminEmails";

/**
 * Server only. Emails the admin that a listing waits for approval. Sent once its package is paid
 * (settleCardcomPayment), not when the seller picks a package, so unpaid orders don't reach the admin.
 */
export async function notifyAdminNewListing(listingId: string): Promise<void> {
  const admin = adminEmail();
  if (!admin) return;
  const listing = await prisma.business.findUniqueOrThrow({
    where: { id: listingId },
    select: {
      id: true,
      listingNumber: true,
      title: true,
      type: true,
      price: true,
      category: { select: { name: true, slug: true } },
      city: { select: { name: true } },
      seller: { select: { fullName: true, email: true, phone: true } },
      trafficReferrer: true,
      utmSource: true,
      utmCampaign: true,
      tier: true,
      planAmount: true,
      planInstallments: true,
      _count: { select: { verificationDocuments: true } },
    },
  });
  const { _count, ...rest } = listing;
  const { subject, html } = adminNewListingEmail({ ...rest, documentCount: _count.verificationDocuments });
  await sendEmail(admin, subject, html, { replyTo: listing.seller.email });
}
