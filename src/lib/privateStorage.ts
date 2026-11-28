import { randomUUID } from "node:crypto";
import { DOCUMENT_PATH } from "@/lib/blobConfig";
import { bucket } from "@/lib/r2";
import { MAX_VERIFICATION_FILE_BYTES, verificationExtension } from "@/lib/financials";

// Private file storage for verification documents. Never publicly reachable:
// the only way to read one is the access-checked route
// /api/verification-documents/[id].
//
// Stored in the private DOCUMENTS R2 bucket (lib/r2) under "verification/<uuid>.<ext>".
const VERIFICATION_PREFIX = "verification";

const CONTENT_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
};

/** Checks the file's first bytes, so a renamed HTML/script file can't pass as a PDF or image. */
function matchesSignature(ext: string, bytes: Buffer): boolean {
  if (ext === "pdf") return bytes.subarray(0, 5).toString("latin1") === "%PDF-";
  if (ext === "png") return bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (ext === "jpg" || ext === "jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  return false;
}

/** Saves a verification document and returns its private storage key, or null if the content isn't really PDF/JPG/PNG. */
export async function saveVerificationDocument(file: File): Promise<string | null> {
  const ext = verificationExtension(file.name);
  if (!ext) return null;
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!matchesSignature(ext, bytes)) return null;

  const key = `${VERIFICATION_PREFIX}/${randomUUID()}.${ext}`;
  const documents = await bucket("DOCUMENTS");
  await documents.put(key, bytes, { httpMetadata: { contentType: CONTENT_TYPES[ext] } });
  return key;
}

export async function readVerificationDocument(key: string): Promise<{ bytes: Buffer; contentType: string } | null> {
  if (!DOCUMENT_PATH.test(key)) return null;
  const contentType = CONTENT_TYPES[key.split(".").pop() ?? ""] ?? "application/octet-stream";

  try {
    const object = await (await bucket("DOCUMENTS")).get(key);
    return object ? { bytes: Buffer.from(await object.arrayBuffer()), contentType } : null;
  } catch {
    return null;
  }
}

/**
 * Confirms a document the browser uploaded straight to the private store is
 * there, within the size limit, and really a PDF/JPG/PNG. Deletes it if not.
 */
export async function verifyUploadedDocument(key: string): Promise<boolean> {
  const file = await readVerificationDocument(key);
  const ext = key.split(".").pop() ?? "";
  const ok = !!file && file.bytes.length <= MAX_VERIFICATION_FILE_BYTES && matchesSignature(ext, file.bytes);
  if (!ok) await deleteVerificationDocuments([key]);
  return ok;
}

export async function deleteVerificationDocuments(keys: string[]): Promise<void> {
  const valid = keys.filter((key) => DOCUMENT_PATH.test(key));
  if (valid.length === 0) return;

  await (await bucket("DOCUMENTS")).delete(valid).catch(() => {});
}
