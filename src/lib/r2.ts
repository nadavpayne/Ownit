import { getCloudflareContext } from "@opennextjs/cloudflare";

// File storage on Cloudflare R2, through the Worker's bindings (wrangler.jsonc): listing photos in
// PHOTOS (public at media.ownit-il.com), verification documents and database backups in DOCUMENTS
// (never public). In `next dev` the bindings are local copies (initOpenNextCloudflareForDev).

/** The few R2 calls this site uses (the full type lives in @cloudflare/workers-types). */
export type R2Object = { body: ReadableStream; size: number; httpMetadata?: { contentType?: string }; arrayBuffer(): Promise<ArrayBuffer> };
export type R2Bucket = {
  put(key: string, value: ArrayBuffer | Uint8Array | ReadableStream, options?: { httpMetadata?: { contentType?: string; cacheControl?: string } }): Promise<unknown>;
  get(key: string): Promise<R2Object | null>;
  delete(keys: string | string[]): Promise<void>;
  list(options?: { prefix?: string; limit?: number; cursor?: string }): Promise<{ objects: { key: string; uploaded: Date }[]; truncated: boolean; cursor?: string }>;
};

type BucketName = "PHOTOS" | "DOCUMENTS";

/** One of the site's R2 buckets. */
export async function bucket(name: BucketName): Promise<R2Bucket> {
  const { env } = await getCloudflareContext({ async: true });
  const found = (env as unknown as Record<string, R2Bucket | undefined>)[name];
  if (!found) throw new Error(`R2 bucket binding ${name} is missing (wrangler.jsonc)`);
  return found;
}
