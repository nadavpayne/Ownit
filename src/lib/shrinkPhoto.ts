// Browser only: makes a listing photo smaller before it is sent. Straight from a phone a photo is 3-8MB,
// and the Worker holds several copies of the whole upload in its 128MB of memory.

/** The longest side after shrinking; the listing page never shows a photo wider than this */
export const MAX_PHOTO_SIDE = 2000;
/** Photos up to this size are sent as they are */
export const SMALL_PHOTO_BYTES = 700 * 1024;
const JPEG_QUALITY = 0.85;

/** The size to draw a photo at: its own, or scaled down so the longest side is MAX_PHOTO_SIDE. */
export function fitPhoto(width: number, height: number): { width: number; height: number } {
  const scale = Math.min(1, MAX_PHOTO_SIDE / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

// A second try after a failed send doesn't shrink the same photos again
const done = new WeakMap<File, File>();

/** The photo as a smaller JPEG, or the original when it's already small, animated, or the browser can't read it (e.g. HEIC in Chrome). */
export async function shrinkPhoto(file: File): Promise<File> {
  if (file.size <= SMALL_PHOTO_BYTES || file.type === "image/gif") return file;
  const known = done.get(file);
  if (known) return known;
  const smaller = await toJpeg(file).catch(() => null);
  const result = smaller && smaller.size < file.size ? smaller : file;
  done.set(file, result);
  return result;
}

/** One at a time: decoding many large photos together can run a phone's browser out of memory. */
export async function shrinkPhotos(files: File[]): Promise<File[]> {
  const result: File[] = [];
  for (const file of files) result.push(await shrinkPhoto(file));
  return result;
}

async function toJpeg(file: File): Promise<File | null> {
  // Applies the photo's EXIF rotation, which the JPEG made here no longer carries
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const { width, height } = fitPhoto(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return null;
    // JPEG has no transparency: a transparent PNG gets a white background, not black
    context.fillStyle = "#fff";
    context.fillRect(0, 0, width, height);
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY));
    return blob && new File([blob], `${file.name.replace(/\.[^.]*$/, "") || "photo"}.jpg`, { type: "image/jpeg" });
  } finally {
    bitmap.close();
  }
}
