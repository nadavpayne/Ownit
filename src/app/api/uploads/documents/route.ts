import { DOCUMENT_PATH, privateBlobToken } from "@/lib/blobConfig";
import { MAX_VERIFICATION_FILE_BYTES } from "@/lib/financials";
import { handleBlobUpload } from "@/lib/uploadRoute";

// Verification documents → the private Blob store. The listing action re-checks
// each file's real content before attaching it (verifyUploadedDocument).
export async function POST(request: Request) {
  return handleBlobUpload(request, {
    token: privateBlobToken(),
    pathPattern: DOCUMENT_PATH,
    allowedContentTypes: ["application/pdf", "image/jpeg", "image/png"],
    maximumSizeInBytes: MAX_VERIFICATION_FILE_BYTES,
  });
}
