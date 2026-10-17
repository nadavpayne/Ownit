import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { safeCallbackUrl } from "@/lib/safeRedirect";
import { needsSignupCompletion } from "@/lib/socialAuth";
import { CompleteSignupForm } from "@/components/auth/CompleteSignupForm";

export const metadata: Metadata = { title: "השלמת ההרשמה - Ownit", robots: { index: false } };

// Where a Google / Apple sign-up lands (the proxy sends it here until it's done):
// accept the terms and add a mobile number, and for a new account pick a name and
// buyer/seller. An account from before the phone was asked only adds the phone.
export default async function CompleteSignupPage({ searchParams }: PageProps<"/complete-signup">) {
  const { callbackUrl } = await searchParams;
  const returnTo = safeCallbackUrl(typeof callbackUrl === "string" ? callbackUrl : null);

  const session = await auth();
  if (!session?.user) redirect(`/login?callbackUrl=${encodeURIComponent(returnTo)}`);

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { fullName: true, email: true, role: true, passwordHash: true, termsAcceptedAt: true, phone: true },
  });
  if (!user) redirect("/login");
  if (!needsSignupCompletion(user) && !session.user.needsConsent) redirect(returnTo);

  const isNew = !user.passwordHash && user.role !== "ADMIN";
  const needsTerms = !user.termsAcceptedAt;
  const needsPhone = !user.phone;

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <h1 className="text-2xl font-extrabold text-slate-900">עוד צעד קטן</h1>
      <p className="mt-2 text-sm text-slate-500">
        {isNew && needsTerms ? "כדי לסיים את ההרשמה" : "כדי להמשיך"} עם <span dir="ltr">{user.email}</span>,{" "}
        {needsTerms ? "צריך לאשר את התנאים." : "צריך להוסיף מספר טלפון נייד."}
      </p>
      <div className="mt-8">
        <CompleteSignupForm
          isNew={isNew}
          needsTerms={needsTerms}
          needsPhone={needsPhone}
          defaultName={user.fullName}
          returnTo={returnTo}
        />
      </div>
    </div>
  );
}
