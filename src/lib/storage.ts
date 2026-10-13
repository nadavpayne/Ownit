import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { put } from "@vercel/blob";
import { publicBlobToken } from "@/lib/blobConfig";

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
