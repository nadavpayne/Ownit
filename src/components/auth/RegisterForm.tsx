"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { registerUser } from "@/actions/auth";
import { Input, Label, ErrorText } from "@/components/ui/Field";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Button } from "@/components/ui/Button";
import { BotCheck } from "@/components/ui/BotCheck";
import { EmailCodeForm } from "@/components/auth/EmailCodeForm";
import { safeCallbackUrl } from "@/lib/safeRedirect";
import { appendTrafficSource } from "@/lib/trafficSource";
import { trackMetaEvent } from "@/lib/metaPixel";

const ROLE_OPTIONS = [
  { value: "BUYER", title: "אני מחפש/ת לקנות עסק", desc: "אשמור עסקים במועדפים ואצור קשר עם מוכרים" },
  { value: "SELLER", title: "אני רוצה למכור עסק", desc: "אוכל לפרסם עסק למכירה ולעקוב אחרי הצפיות" },
] as const;

// Must match the error registerUser returns for an existing address (actions/auth)
const ALREADY_REGISTERED = "כתובת האימייל כבר רשומה במערכת";

/**
 * On its own page the form navigates to ?callbackUrl= when done. Embedded (the
 * end of the add-business wizard) it calls onSuccess instead and stays put, and
 * defaults prefill what the user already typed there. When the address needs
 * confirming, the 5-digit code from the email is typed in right here, and the
 * user ends up signed in either way.
 */
export function RegisterForm({
  onSuccess,
  defaults,
  defaultRole = "BUYER",
  hideRolePicker = false,
}: {
  onSuccess?: () => void;
  defaults?: { fullName?: string; email?: string; phone?: string };
  defaultRole?: "BUYER" | "SELLER";
  /** When the context already says which (publishing a listing = seller) */
  hideRolePicker?: boolean;
} = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [role, setRole] = useState<"BUYER" | "SELLER">(defaultRole);
  const [error, setError] = useState<string | null>(null);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  // Kept in memory only until the code is confirmed, to sign in without retyping it
  const pendingPassword = useRef("");
  const [isPending, startTransition] = useTransition();

  async function signInAndContinue(email: string, password: string) {
    const signInResult = await signIn("credentials", { email, password, redirect: false });
    pendingPassword.current = "";

    const callbackUrl = safeCallbackUrl(searchParams.get("callbackUrl"));

    if (onSuccess && !signInResult?.error) {
      onSuccess();
      return;
    }
    if (signInResult?.error) {
      router.push(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
      return;
    }

    router.push(callbackUrl);
    router.refresh();
  }

  if (pendingEmail) {
    return <EmailCodeForm email={pendingEmail} onVerified={() => signInAndContinue(pendingEmail, pendingPassword.current)} />;
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        formData.set("role", role);
        appendTrafficSource(formData);
        setError(null);

        startTransition(async () => {
          const result = await registerUser(formData);
          if (!result.success) {
            setError(result.error);
            return;
          }
          // The account exists from here on, also when its email code is still to be typed
          trackMetaEvent("CompleteRegistration");
          const email = String(formData.get("email") ?? "");
          const password = String(formData.get("password") ?? "");
          if (result.needsVerification) {
            pendingPassword.current = password;
            setPendingEmail(email);
            return;
          }
          await signInAndContinue(email, password);
        });
      }}
      className="flex flex-col gap-5"
    >
      {!hideRolePicker && (
      <div>
        <Label>אני נרשם/ת בתור</Label>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {ROLE_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setRole(option.value)}
              aria-pressed={role === option.value}
              className={`rounded-xl border-2 p-4 text-right transition-colors ${
                role === option.value
                  ? "border-brand-600 bg-brand-50"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <p className="font-semibold text-slate-900">{option.title}</p>
              <p className="mt-1 text-xs text-slate-500">{option.desc}</p>
            </button>
          ))}
        </div>
      </div>
      )}

      <div>
        <Label htmlFor="fullName" required>שם מלא</Label>
        <Input id="fullName" name="fullName" required maxLength={100} autoComplete="name" defaultValue={defaults?.fullName} />
      </div>

      <div>
        <Label htmlFor="email" required>אימייל</Label>
        <Input id="email" name="email" type="email" required maxLength={200} autoComplete="email" defaultValue={defaults?.email} />
      </div>

      <div>
        <Label htmlFor="phone" required>טלפון</Label>
        <Input id="phone" name="phone" type="tel" required maxLength={20} autoComplete="tel" placeholder="050-1234567" defaultValue={defaults?.phone} />
      </div>

      <div>
        <Label htmlFor="password" required>סיסמה</Label>
        <PasswordInput
          id="password"
          name="password"
          required
          minLength={8}
          maxLength={72}
          autoComplete="new-password"
          aria-describedby="password-hint"
        />
        <p id="password-hint" className="mt-1.5 text-xs text-slate-500">לפחות 8 תווים</p>
      </div>

      <label className="flex cursor-pointer items-start gap-2 text-sm text-slate-700">
        <input type="checkbox" name="acceptTerms" required className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600" />
        <span>
          מלאו לי 18, וקראתי ואני מסכים/ה ל
          <Link href="/terms" target="_blank" className="font-semibold text-brand-700 underline underline-offset-2">תקנון</Link>
          {" "}ול
          <Link href="/privacy" target="_blank" className="font-semibold text-brand-700 underline underline-offset-2">מדיניות הפרטיות</Link>
          <span className="text-red-500"> *</span>
        </span>
      </label>

      {/* Honeypot — hidden from people and screen readers; bots fill it in */}
      <div aria-hidden="true" className="absolute h-px w-px overflow-hidden opacity-0 [clip:rect(0,0,0,0)]">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <BotCheck />

      <ErrorText>{error}</ErrorText>
      {error === ALREADY_REGISTERED && (
        <p className="-mt-2 text-sm text-slate-600">
          זה החשבון שלכם?{" "}
          <Link href={`/login?callbackUrl=${encodeURIComponent(safeCallbackUrl(searchParams.get("callbackUrl")))}`} className="font-semibold text-brand-600 hover:underline">התחברות</Link>
          {" · "}
          <Link href="/forgot-password" className="font-semibold text-brand-600 hover:underline">שכחתי סיסמה</Link>
        </p>
      )}

      <Button type="submit" loading={isPending} className="mt-2">
        {isPending ? "נרשם..." : "הרשמה"}
      </Button>
    </form>
  );
}
