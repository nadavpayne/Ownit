import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_PATH_HEADER } from "@/lib/adminPath";

// Admin pages: pass the requested path along, so a signed-out admin who opens a
// link (e.g. "לטיפול בפנייה" in a new-lead email) is sent to login and then
// straight back to that page. The access check itself is in lib/adminGuard.
export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set(ADMIN_PATH_HEADER, request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: "/admin/:path*",
};
