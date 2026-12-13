import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { SocialButtons } from "@/components/auth/SocialButtons";
import { SOCIAL_PROVIDERS, type SocialProvider } from "@/lib/socialAuth";

export const metadata: Metadata = { title: "הרשמה", robots: { index: false, follow: true } };

const socialProviders = (Object.keys(SOCIAL_PROVIDERS) as SocialProvider[]).filter((p) => SOCIAL_PROVIDERS[p]);

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ reason?: string; callbackUrl?: string }> }) {
  const { reason, callbackUrl } = await searchParams;
  // A card's heart sends signed-out visitors here with reason=favorite (components/business/CardFavoriteHeart)
  const fromFavorite = reason === "favorite";
  // /add-business sends signed-out visitors here first (app/add-business/page.tsx)
  const fromSell = reason === "sell";
  const loginHref = callbackUrl?.startsWith("/") ? `/login?callbackUrl=${encodeURIComponent(callbackUrl)}` : "/login";

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 pb-16 pt-6 sm:pt-12">
      {fromFavorite ? (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-4">
          <svg viewBox="0 0 24 24" className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true">
            <path
              d="M12 20.5s-7.5-4.6-9.3-9.2C1.5 8.2 3.4 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.6 0 5.5 3.7 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"
              fill="#ea580c"
            />
          </svg>
          <div>
            <p className="font-bold text-slate-900">כמעט שמרנו את העסק בשבילך</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              כדי לשמור עסקים במועדפים צריך משתמש. ההרשמה חינמית ולוקחת פחות מדקה, ומיד אחריה העסק יישמר לך.
            </p>
          </div>
        </div>
      ) : fromSell ? (
        <div className="mb-6 rounded-2xl border border-brand-200 bg-brand-50 p-4">
          <p className="font-bold text-slate-900">לפני שמפרסמים, פותחים חשבון</p>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            ההרשמה חינמית ולוקחת פחות מדקה. אחרי אישור האימייל נחזור ישר לטופס הפרסום, ופרטי הקשר שלך כבר יהיו ממולאים.
          </p>
        </div>
      ) : null}

      <h1 className="text-2xl font-extrabold text-slate-900">הרשמה</h1>
      {!fromFavorite && !fromSell && <p className="mt-2 text-sm text-slate-500">ההרשמה חינמית ולוקחת פחות מדקה</p>}

      <div className="mt-6">
        <Suspense>
          <SocialButtons providers={socialProviders} />
          {fromSell ? <RegisterForm defaultRole="SELLER" hideRolePicker /> : <RegisterForm />}
        </Suspense>
      </div>

      <p className="mt-6 text-center text-sm text-slate-500">
        כבר יש לכם חשבון?{" "}
        <Link href={loginHref} className="font-semibold text-brand-600">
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
