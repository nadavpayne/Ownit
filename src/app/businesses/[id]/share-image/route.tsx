import { prisma } from "@/lib/prisma";
import { isIllustrativeImage } from "@/lib/images";
import { isPublicListing } from "@/lib/listingMeta";
import { renderListingOgImage } from "@/lib/ogListingCard";
import { absoluteUrl } from "@/lib/seo/site";
import { listingIdFromParam } from "@/lib/seo/slugs";

// Branded 1200×630 share card: the og:image of every listing, with the seller's photo in it
// when there is one. Pending and rejected listings get the generic card, so this route can't
// reveal what isn't public yet.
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
      mainImageUrl: true,
      images: { select: { url: true }, orderBy: { order: "asc" }, take: 1 },
      category: { select: { name: true } },
      city: { select: { name: true } },
    },
  });
  const photo = b ? (b.mainImageUrl ?? b.images[0]?.url ?? null) : null;
  const card = await renderListingOgImage(
    b && isPublicListing(b.status)
      ? {
          listingNumber: b.listingNumber,
          title: b.title,
          city: b.city.name,
          category: b.category.name,
          price: b.price,
          verified: b.verificationStatus === "VERIFIED",
          sold: b.status === "SOLD",
          photo: photo && !isIllustrativeImage(photo) ? absoluteUrl(photo) : null,
        }
      : null
  );
  return asJpeg(card);
}

/**
 * The card as a JPEG: with a photo inside, the PNG runs to several hundred KB, and WhatsApp
 * shows no preview for images over about 300KB. Falls back to the PNG if sharp is missing.
 */
async function asJpeg(card: Response): Promise<Response> {
  const png = Buffer.from(await card.arrayBuffer());
  try {
    const sharp = (await import("sharp")).default;
    const jpeg = await sharp(png).jpeg({ quality: 80, mozjpeg: true }).toBuffer();
    return new Response(new Uint8Array(jpeg), {
      // Price and status can change, so the card isn't cached for long
      headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800" },
    });
  } catch {
    return new Response(new Uint8Array(png), { headers: { "content-type": "image/png", "cache-control": "public, max-age=3600, s-maxage=86400" } });
  }
}
