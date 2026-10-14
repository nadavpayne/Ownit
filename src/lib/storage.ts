import { writeFile, mkdir, unlink } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { del, put } from "@vercel/blob";
import { isOwnBlobImageUrl, publicBlobToken } from "@/lib/blobConfig";

const UPLOADS_DIR = path.join(process.cwd(), "public", "uploads");

/**
 * Saves a listing photo and returns its public URL: the public Vercel Blob
 * store in production, local disk in development. In production the browser
 * normally uploads photos itself (see /api/uploads/images); this is the path
 * for files that reach the server.
 */
export async function saveImage(file: File): Promise<string> {
  const ext = path.extname(file.name).toLowerCase() || ".jpg";
  const filename = `${randomUUID()}${ext}`;

  const token = publicBlobToken();
  if (token) {
    const blob = await put(`listings/${filename}`, file, { access: "public", token, contentType: file.type || undefined });
    return blob.url;
  }

  await mkdir(UPLOADS_DIR, { recursive: true });
  await writeFile(path.join(UPLOADS_DIR, filename), Buffer.from(await file.arrayBuffer()));
  return `/uploads/${filename}`;
}

export async function saveImages(files: File[]): Promise<string[]> {
  return Promise.all(files.map(saveImage));
}

/**
 * Deletes uploaded listing photos (account deletion). Only touches files this
 * site uploaded — our Blob store or /uploads on disk — never the bundled
 * /images used by the demo listings. Best effort: a failure here is logged and
 * doesn't stop the deletion of the database rows.
 */
export async function deleteImages(urls: string[]): Promise<void> {
  const blobUrls = urls.filter(isOwnBlobImageUrl);
  const token = publicBlobToken();
  if (token && blobUrls.length > 0) {
    await del(blobUrls, { token }).catch((error) => console.error("[storage] deleting listing photos failed", error));
  }

  const localFiles = urls
    .map((url) => /^\/uploads\/([0-9a-f-]{36}\.[a-z]+)$/.exec(url)?.[1])
    .filter((name): name is string => !!name);
  await Promise.all(localFiles.map((name) => unlink(path.join(UPLOADS_DIR, name)).catch(() => {})));
}
