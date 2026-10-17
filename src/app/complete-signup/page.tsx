import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { safeCallbackUrl } from "@/lib/safeRedirect";
import { CompleteSignupForm } from "@/components/auth/CompleteSignupForm";

export const metadata: Metadata = { title: "השלמת ההרשמה - Ownit", robots: { index: false } };

// Where a Google / Apple sign-up lands (the proxy sends it here until it's done):
// accept the terms, and for a new account pick a name and buyer/seller.
export default async function CompleteSignupPage({ searchParams }: PageProps<"/complete-signup">) {
  const { callbackUrl } = await searchParams;
  const returnTo = safeCallbackUrl(typeof callbackUrl === "string" ? callbackUrl : null);

  const session = await auth();
  if (!session?.user) redirect(`/login?callbackUrl=${encodeURIComponent(returnTo)}`);

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { fullName: true, email: true, role: true, passwordHash: true, termsAcceptedAt: true },
  });
  if (!user) redirect("/login");
  if (user.termsAcceptedAt && !session.user.needsConsent) redirect(returnTo);

  const isNew = !user.passwordHash && user.role !== "ADMIN";

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <h1 className="text-2xl font-extrabold text-slate-900">עוד צעד קטן</h1>
      <p className="mt-2 text-sm text-slate-500">
        {isNew ? "כדי לסיים את ההרשמה" : "כדי להמשיך"} עם <span dir="ltr">{user.email}</span>, צריך לאשר את התנאים.
      </p>
      <div className="mt-8">
        <CompleteSignupForm isNew={isNew} defaultName={user.fullName} returnTo={returnTo} />
      </div>
    </div>
  );
}
