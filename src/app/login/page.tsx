import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";
import { SocialButtons } from "@/components/auth/SocialButtons";
import { SOCIAL_PROVIDERS, type SocialProvider } from "@/lib/socialAuth";

export const metadata: Metadata = { title: "התחברות", robots: { index: false, follow: true } };

const socialProviders = (Object.keys(SOCIAL_PROVIDERS) as SocialProvider[]).filter((p) => SOCIAL_PROVIDERS[p]);

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const { callbackUrl } = await searchParams;
  // Keep the way back (e.g. to /add-business) when switching to sign-up
  const registerHref = callbackUrl?.startsWith("/") ? `/register?callbackUrl=${encodeURIComponent(callbackUrl)}` : "/register";
  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <h1 className="text-2xl font-extrabold text-slate-900">התחברות</h1>
      <p className="mt-2 text-sm text-slate-500">התחברו כדי לפרסם עסק, לשמור מועדפים וליצור קשר עם מוכרים</p>

      <div className="mt-8">
        <Suspense>
          <SocialButtons providers={socialProviders} />
          <LoginForm />
        </Suspense>
      </div>

      <p className="mt-6 text-center text-sm text-slate-500">
        אין לכם חשבון?{" "}
        <Link href={registerHref} className="font-semibold text-brand-600">
          הרשמה
        </Link>
      </p>
    </div>
  );
}
