import { prisma } from "@/lib/prisma";
import { bucket } from "@/lib/r2";
import { photoKey } from "@/lib/storage";
import { SITE_URL } from "@/lib/seo/site";
import type { ZipEntry } from "@/lib/zip";

// A listing's photos as files, for the admin's "download photos" ZIP. Data only, no auth: the route checks that.

/** The file extension of a photo URL (".jpg"), ".jpg" when it has none. */
function extensionOf(url: string): string {
  return /\.([a-z0-9]{2,5})(?:\?|$)/i.exec(url)?.[0].replace(/\?$/, "").toLowerCase() ?? ".jpg";
}

/** One photo's bytes: from the PHOTOS bucket when we stored it, otherwise over HTTP (bundled /images). */
async function readPhoto(url: string): Promise<Uint8Array | null> {
  const key = photoKey(url);
  if (key) {
    const object = await (await bucket("PHOTOS")).get(key);
    if (object) return new Uint8Array(await object.arrayBuffer());
  }
  const response = await fetch(url.startsWith("/") ? `${SITE_URL}${url}` : url);
  return response.ok ? new Uint8Array(await response.arrayBuffer()) : null;
}

/**
 * The listing's photos in their display order, named "ownit-1082-01.jpg" and so on, plus the listing
 * number for the ZIP's own name. Null when there is no such listing. A photo that can't be read is skipped.
 */
export async function getListingPhotoFiles(businessId: string): Promise<{ listingNumber: number; files: ZipEntry[] } | null> {
  const business = await prisma.business.findUnique({
    where: { id: businessId },
    select: { listingNumber: true, images: { orderBy: { order: "asc" }, select: { url: true } } },
  });
  if (!business) return null;

  const photos = await Promise.all(business.images.map(({ url }) => readPhoto(url).catch(() => null)));
  const files = business.images.flatMap(({ url }, i) => {
    const data = photos[i];
    const name = `ownit-${business.listingNumber}-${String(i + 1).padStart(2, "0")}${extensionOf(url)}`;
    return data ? [{ name, data }] : [];
  });
  return { listingNumber: business.listingNumber, files };
}
