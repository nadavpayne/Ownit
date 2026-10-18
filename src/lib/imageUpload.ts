import { upload } from "@vercel/blob/client";

// Browser side: sends a listing photo straight to the public Blob store
// (production, where the server only accepts small requests) and returns its URL.
// The upload route only accepts these types, under listings/<uuid>.<ext>.

const IMAGE_EXTENSIONS: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
};

/** Photo types the upload route accepts, for checking files before they're sent. */
export const ACCEPTED_IMAGE_TYPES = Object.keys(IMAGE_EXTENSIONS);

export async function uploadListingPhoto(file: File, onProgress?: (percentage: number) => void): Promise<string> {
  const extension = IMAGE_EXTENSIONS[file.type] ?? ".jpg";
  const blob = await upload(`listings/${crypto.randomUUID()}${extension}`, file, {
    access: "public",
    handleUploadUrl: "/api/uploads/images",
    onUploadProgress: onProgress ? ({ percentage }) => onProgress(percentage) : undefined,
  });
  return blob.url;
}
