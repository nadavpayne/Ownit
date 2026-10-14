import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { HOUR, isRateLimited } from "@/lib/rateLimit";

// Thrown on purpose below; anything else is an internal error and isn't shown to the browser
class UploadRejected extends Error {}

// A listing has at most a few dozen files, so this only stops scripted abuse
const UPLOAD_TOKENS_PER_HOUR = 100;

/**
 * Shared handler for the browser-to-Blob upload routes. Vercel caps request
 * bodies at 4.5MB, so the add-business wizard uploads files straight to Blob;
 * this route only hands out a short-lived, single-path upload token, and only
 * to signed-in users.
 */
export async function handleBlobUpload(
  request: Request,
  {
    token,
    pathPattern,
    allowedContentTypes,
    maximumSizeInBytes,
  }: { token: string | undefined; pathPattern: RegExp; allowedContentTypes: string[]; maximumSizeInBytes: number }
) {
  if (!token) return NextResponse.json({ error: "Uploads are not configured" }, { status: 503 });

  const body = (await request.json()) as HandleUploadBody;
  try {
    const result = await handleUpload({
      token,
      request,
      body,
      onBeforeGenerateToken: async (pathname) => {
        const session = await auth();
        if (!session?.user) throw new UploadRejected("יש להתחבר כדי להעלות קבצים");
        if (!pathPattern.test(pathname)) throw new UploadRejected("Invalid upload path");
        if (await isRateLimited(`upload:${session.user.id}`, UPLOAD_TOKENS_PER_HOUR, HOUR)) {
          throw new UploadRejected("הועלו יותר מדי קבצים בזמן קצר. נסו שוב בעוד שעה.");
        }
        return { allowedContentTypes, maximumSizeInBytes, addRandomSuffix: false, allowOverwrite: false };
      },
    });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof UploadRejected) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("[upload] failed", error);
    return NextResponse.json({ error: "ההעלאה נכשלה, נסו שוב" }, { status: 400 });
  }
}
