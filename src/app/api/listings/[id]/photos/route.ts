import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { getListingPhotoFiles } from "@/lib/listings/listingPhotos";
import { createZip } from "@/lib/zip";

// Admin only: all of a listing's photos in one ZIP ("ownit-1082-photos.zip"), from the listing page's
// "הורדת התמונות" button. Anyone else gets a 404, so the route doesn't reveal itself.
export async function GET(_request: NextRequest, ctx: RouteContext<"/api/listings/[id]/photos">) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return notFound();

  const photos = await getListingPhotoFiles((await ctx.params).id);
  if (!photos || photos.files.length === 0) return notFound();

  return new Response(new Uint8Array(createZip(photos.files)), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="ownit-${photos.listingNumber}-photos.zip"`,
      "Cache-Control": "private, no-store",
    },
  });
}

function notFound() {
  return new Response("Not found", { status: 404, headers: { "Cache-Control": "private, no-store" } });
}
