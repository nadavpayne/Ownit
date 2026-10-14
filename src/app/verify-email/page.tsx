import type { Metadata } from "next";
import { ConfirmEmailButton } from "@/components/auth/ConfirmEmailButton";

export const metadata: Metadata = { title: "אישור החשבון - Ownit", robots: { index: false } };

// Landing page of the link in the sign-up email. Confirming takes a click on the
// button, so email security scanners that open links can't confirm on their own.
export default async function VerifyEmailPage({ searchParams }: PageProps<"/verify-email">) {
  const { token } = await searchParams;

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <h1 className="text-2xl font-extrabold text-slate-900">אישור החשבון</h1>
      <div className="mt-8">
        <ConfirmEmailButton token={typeof token === "string" ? token : ""} />
      </div>
    </div>
  );
}
