import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { SocialButtons } from "@/components/auth/SocialButtons";
import { SOCIAL_PROVIDERS, type SocialProvider } from "@/lib/socialAuth";

export const metadata: Metadata = { title: "הרשמה", robots: { index: false } };

const socialProviders = (Object.keys(SOCIAL_PROVIDERS) as SocialProvider[]).filter((p) => SOCIAL_PROVIDERS[p]);

export default function RegisterPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <h1 className="text-2xl font-extrabold text-slate-900">הרשמה</h1>
      <p className="mt-2 text-sm text-slate-500">ההרשמה חינמית ולוקחת פחות מדקה</p>

      <div className="mt-8">
        <Suspense>
          <SocialButtons providers={socialProviders} />
          <RegisterForm />
        </Suspense>
      </div>

      <p className="mt-6 text-center text-sm text-slate-500">
        כבר יש לכם חשבון?{" "}
        <Link href="/login" className="font-semibold text-brand-600">
          התחברות
        </Link>
        {" · "}
        <Link href="/forgot-password" className="font-semibold text-brand-600">
          שכחתי סיסמה
        </Link>
      </p>
    </div>
  );
}
