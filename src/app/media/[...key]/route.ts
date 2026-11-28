import { IMAGE_PATH } from "@/lib/blobConfig";
import { bucket } from "@/lib/r2";

// Listing photos from the PHOTOS R2 bucket. File names are random UUIDs that never change, so
// browsers and Cloudflare's CDN may keep them for a year.
export async function GET(_request: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.join("/");
  if (!IMAGE_PATH.test(key)) return new Response("Not found", { status: 404 });

  const photos = await bucket("PHOTOS");
  const object = await photos.get(key);
  if (!object) return new Response("Not found", { status: 404 });

  return new Response(object.body, {
    headers: {
      "content-type": object.httpMetadata?.contentType ?? "application/octet-stream",
      "content-length": String(object.size),
      "cache-control": "public, max-age=31536000, immutable",
    },
  });
}
