// Vercel Blob setup. A Blob store is either public or private for life, so
// production uses two stores: listing photos in a public one
// (BLOB_READ_WRITE_TOKEN) and verification documents in a private one
// (PRIVATE_BLOB_READ_WRITE_TOKEN — connect the store with the env prefix
// "PRIVATE_BLOB"). Without the tokens (local development) files go to disk.

export const IMAGE_PATH = /^listings\/[0-9a-f-]{36}\.(jpg|jpeg|png|webp|gif|avif)$/;
export const DOCUMENT_PATH = /^verification\/[0-9a-f-]{36}\.(pdf|jpg|jpeg|png)$/;
export const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

export function publicBlobToken(): string | undefined {
  return process.env.BLOB_READ_WRITE_TOKEN || undefined;
}

export function privateBlobToken(): string | undefined {
  return process.env.PRIVATE_BLOB_READ_WRITE_TOKEN || undefined;
}

/** True when the browser should upload files straight to Blob (Vercel caps request bodies at 4.5MB). */
export function isDirectUploadEnabled(): boolean {
  return Boolean(publicBlobToken() && privateBlobToken());
}

/** A listing photo URL that came from our public Blob store, as returned by the browser upload. */
export function isOwnBlobImageUrl(value: string): boolean {
  try {
    const url = new URL(value);
    const token = publicBlobToken();
    // Token format: vercel_blob_rw_<storeId>_<secret>; the store id is the URL's subdomain
    const storeId = token?.split("_")[3]?.toLowerCase();
    return (
      url.protocol === "https:" &&
      !!storeId &&
      url.hostname === `${storeId}.public.blob.vercel-storage.com` &&
      IMAGE_PATH.test(url.pathname.slice(1))
    );
  } catch {
    return false;
  }
}
