import { IMAGE_PATH, MAX_IMAGE_BYTES, publicBlobToken } from "@/lib/blobConfig";
import { handleBlobUpload } from "@/lib/uploadRoute";

// Listing photos → the public Blob store.
export async function POST(request: Request) {
  return handleBlobUpload(request, {
    token: publicBlobToken(),
    pathPattern: IMAGE_PATH,
    allowedContentTypes: ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"],
    maximumSizeInBytes: MAX_IMAGE_BYTES,
  });
}
