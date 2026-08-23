import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

const UPLOADS_DIR = path.join(process.cwd(), "public", "uploads");

/**
 * Local-disk image storage for development. Swap the body of this function
 * for an S3/Cloudinary upload call later — callers only depend on getting
 * back a public URL, not on where the bytes actually live.
 */
export async function saveImage(file: File): Promise<string> {
  await mkdir(UPLOADS_DIR, { recursive: true });

  const ext = path.extname(file.name) || ".jpg";
  const filename = `${randomUUID()}${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  await writeFile(path.join(UPLOADS_DIR, filename), buffer);

  return `/uploads/${filename}`;
}

export async function saveImages(files: File[]): Promise<string[]> {
  return Promise.all(files.map(saveImage));
}
