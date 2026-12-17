import path from "node:path";
import { randomUUID } from "node:crypto";
import { bucket } from "@/lib/r2";

// Listing photos in the PHOTOS R2 bucket under listings/<uuid>.<ext>, served by Cloudflare straight
// from the bucket at PHOTOS_URL (the bucket's custom domain), so next/image treats them as remote images.

export const PHOTOS_URL = "https://media.ownit-il.com";
const MEDIA_URL = /^https:\/\/media\.ownit-il\.com\/(listings\/[0-9a-f-]{36}\.[a-z]+)$/;

/** Saves a listing photo and returns its URL (PHOTOS_URL/listings/<uuid>.<ext>). */
export async function saveImage(file: File): Promise<string> {
  const ext = path.extname(file.name).toLowerCase() || ".jpg";
  const key = `listings/${randomUUID()}${ext}`;
  const photos = await bucket("PHOTOS");
  // A random name per upload never changes, so browsers and next/image may cache it for good
  // (OpenNext only gives optimized images a long cache when the source says "immutable")
  await photos.put(key, await file.arrayBuffer(), {
    httpMetadata: { contentType: file.type || undefined, cacheControl: "public, max-age=31536000, immutable" },
  });
  return `${PHOTOS_URL}/${key}`;
}

/** The R2 key of a photo this site stored ("listings/<uuid>.jpg"), or undefined for any other URL. */
export function photoKey(url: string): string | undefined {
  return MEDIA_URL.exec(url)?.[1];
}

/** Saves several listing photos, returning their URLs in the same order. */
export async function saveImages(files: File[]): Promise<string[]> {
  return Promise.all(files.map(saveImage));
}

/**
 * Deletes uploaded listing photos (account deletion). Only touches photos this site stored
 * (PHOTOS_URL/listings/…), never the bundled /images of the demo listings. Best effort: a failure
 * is logged and doesn't stop the deletion of the database rows.
 */
export async function deleteImages(urls: string[]): Promise<void> {
  const keys = urls.map(photoKey).filter((key): key is string => !!key);
  if (keys.length === 0) return;
  const photos = await bucket("PHOTOS");
  await photos.delete(keys).catch((error) => console.error("[storage] deleting listing photos failed", error));
}
