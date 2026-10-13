import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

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
        if (!session?.user) throw new Error("יש להתחבר כדי להעלות קבצים");
        if (!pathPattern.test(pathname)) throw new Error("Invalid upload path");
        return { allowedContentTypes, maximumSizeInBytes, addRandomSuffix: false, allowOverwrite: false };
      },
    });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
