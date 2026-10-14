import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { safeCallbackUrl } from "@/lib/safeRedirect";
import { ADMIN_PATH_HEADER } from "@/lib/adminPath";

/**
 * Gate for admin pages. Signed out → the login page, coming back here after;
 * signed in without the admin role → 404, so the admin area doesn't reveal it exists.
 */
export async function requireAdminPage() {
  const session = await auth();
  if (!session?.user) {
    const path = safeCallbackUrl((await headers()).get(ADMIN_PATH_HEADER) ?? "/admin");
    redirect(`/login?callbackUrl=${encodeURIComponent(path)}`);
  }
  if (session.user.role !== "ADMIN") notFound();
  return session;
}
