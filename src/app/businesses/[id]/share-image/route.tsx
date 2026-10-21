import { prisma } from "@/lib/prisma";
import { isPublicListing } from "@/lib/listingMeta";
import { renderListingOgImage } from "@/lib/ogListingCard";
import { listingIdFromParam } from "@/lib/seo/slugs";

// Branded 1200×630 share card, used as og:image when a listing has no real photo (none, or an
// illustrative stock one). Pending and rejected listings get the generic card, so this route
// can't reveal what isn't public yet.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = listingIdFromParam((await params).id);
  const b = await prisma.business.findUnique({
    where: { id },
    select: {
      listingNumber: true,
      title: true,
      status: true,
      price: true,
      verificationStatus: true,
      category: { select: { name: true } },
      city: { select: { name: true } },
    },
  });
  return renderListingOgImage(
    b && isPublicListing(b.status)
      ? {
          listingNumber: b.listingNumber,
          title: b.title,
          city: b.city.name,
          category: b.category.name,
          price: b.price,
          verified: b.verificationStatus === "VERIFIED",
          sold: b.status === "SOLD",
        }
      : null
  );
}
