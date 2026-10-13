import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { readVerificationDocument } from "@/lib/privateStorage";

// The only way to read a verification document. Files live outside /public,
// and this route serves one only to the listing's owner or an admin. Anyone
// else gets the same 404 as for a document that doesn't exist, so the route
// doesn't reveal which ids are real.
export async function GET(_request: NextRequest, ctx: RouteContext<"/api/verification-documents/[id]">) {
  const { id } = await ctx.params;
  const session = await auth();
  if (!session?.user) return notFound();

  const document = await prisma.verificationDocument.findUnique({
    where: { id },
    select: { fileUrl: true, fileName: true, business: { select: { sellerId: true } } },
  });
  if (!document) return notFound();

  const allowed = session.user.role === "ADMIN" || session.user.id === document.business.sellerId;
  if (!allowed) return notFound();

  const file = await readVerificationDocument(document.fileUrl);
  if (!file) return notFound();

  return new Response(new Uint8Array(file.bytes), {
    headers: {
      "Content-Type": file.contentType,
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(document.fileName)}`,
      // Personal financial documents: never cache in shared caches or the browser
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function notFound() {
  return new Response("Not found", { status: 404, headers: { "Cache-Control": "private, no-store" } });
}
