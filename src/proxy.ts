import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { ADMIN_PATH_HEADER } from "@/lib/adminPath";
import { isMaintenance, maintenanceResponse } from "@/lib/maintenance";

// Pages a Google / Apple sign-up may open before accepting the terms. Login and
// register stay open too: a session whose user is gone is sent to /login, and
// gating it would loop.
const CONSENT_FREE_PATHS = ["/complete-signup", "/login", "/register", "/terms", "/privacy", "/accessibility", "/licenses"];

function isConsentFree(pathname: string) {
  return CONSENT_FREE_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  // www → the bare domain (Vercel's domain settings did this before the move to Cloudflare)
  if (request.headers.get("host") === "www.ownit-il.com") return NextResponse.redirect(`https://ownit-il.com${pathname}${search}`, 308);
  if (isMaintenance()) return maintenanceResponse();
  // The API is in the matcher only for maintenance mode; otherwise it passes straight through
  if (pathname.startsWith("/api/")) return NextResponse.next();

  // A Google / Apple sign-up that hasn't accepted the terms yet (see
  // /complete-signup) can't use the site until it does. Only the session
  // cookie is decoded here, no database call.
  if (!isConsentFree(pathname)) {
    const token = await getToken({
      req: request,
      secret: process.env.AUTH_SECRET,
      secureCookie: request.nextUrl.protocol === "https:",
    });
    if (token?.needsConsent) {
      const url = request.nextUrl.clone();
      url.pathname = "/complete-signup";
      url.search = `?${new URLSearchParams({ callbackUrl: pathname + search })}`;
      return NextResponse.redirect(url);
    }
  }

  // Admin pages: pass the requested path along, so a signed-out admin who opens a
  // link (e.g. "לטיפול בפנייה" in a new-lead email) is sent to login and then
  // straight back to that page. The access check itself is in lib/adminGuard.
  if (pathname.startsWith("/admin")) {
    const headers = new Headers(request.headers);
    headers.set(ADMIN_PATH_HEADER, pathname + search);
    return NextResponse.next({ request: { headers } });
  }

  return NextResponse.next();
}

export const config = {
  // Pages and the API (the API only for maintenance mode); not build assets or public files
  matcher: ["/((?!_next/|images/|uploads/|brand/|favicon.ico|icon.png|apple-icon.png|robots.txt|sitemap.xml).*)"],
};
