"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { registerUser } from "@/actions/auth";
import { Input, Label, ErrorText } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { BotCheck } from "@/components/ui/BotCheck";
import { safeCallbackUrl } from "@/lib/safeRedirect";

const ROLE_OPTIONS = [
  { value: "BUYER", title: "אני מחפש/ת לקנות עסק", desc: "אשמור עסקים במועדפים ואצור קשר עם מוכרים" },
  { value: "SELLER", title: "אני רוצה למכור עסק", desc: "אוכל לפרסם עסק למכירה ולעקוב אחרי הצפיות" },
] as const;

// Must match the error registerUser returns for an existing address (actions/auth)
const ALREADY_REGISTERED = "כתובת האימייל כבר רשומה במערכת";

/**
 * On its own page the form navigates to ?callbackUrl= when done. Embedded (the
 * end of the add-business wizard) it calls onSuccess instead and stays put, and
 * defaults prefill what the user already typed there.
 */
export function RegisterForm({
  onSuccess,
  onNeedsVerification,
  defaults,
  defaultRole = "BUYER",
}: {
  onSuccess?: () => void;
  onNeedsVerification?: (email: string) => void;
  defaults?: { fullName?: string; email?: string; phone?: string };
  defaultRole?: "BUYER" | "SELLER";
} = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [role, setRole] = useState<"BUYER" | "SELLER">(defaultRole);
  const [error, setError] = useState<string | null>(null);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (pendingEmail) {
    return (
      <div role="status" className="rounded-xl bg-emerald-50 px-5 py-5 text-emerald-900">
        <p className="text-lg font-bold">כמעט סיימנו — בדקו את המייל</p>
        <p className="mt-2 text-sm">
          שלחנו קישור לאישור החשבון אל <span dir="ltr" className="font-semibold">{pendingEmail}</span>.
          לחיצה על הקישור תפעיל את החשבון, ואז אפשר להתחבר.
        </p>
        <p className="mt-3 text-xs text-emerald-800">
          לא הגיע תוך כמה דקות? בדקו בתיקיית הספאם, או{" "}
          <Link href="/login" className="font-semibold underline">
            שלחו את הקישור שוב מעמוד ההתחברות
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        formData.set("role", role);
        setError(null);

        startTransition(async () => {
          const result = await registerUser(formData);
          if (!result.success) {
            setError(result.error);
            return;
          }
          if (result.needsVerification) {
            const email = String(formData.get("email") ?? "");
            if (onNeedsVerification) onNeedsVerification(email);
            else setPendingEmail(email);
            return;
          }

          const signInResult = await signIn("credentials", {
            email: formData.get("email"),
            password: formData.get("password"),
            redirect: false,
          });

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
        });
      }}
      className="flex flex-col gap-5"
    >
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
        <Input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          maxLength={72}
          autoComplete="new-password"
          aria-describedby="password-hint"
        />
        <p id="password-hint" className="mt-1.5 text-xs text-slate-500">לפחות 8 תווים</p>
      </div>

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
          <Link href="/login" className="font-semibold text-brand-600 hover:underline">התחברות</Link>
          {" · "}
          <Link href="/forgot-password" className="font-semibold text-brand-600 hover:underline">שכחתי סיסמה</Link>
        </p>
      )}

      <Button type="submit" disabled={isPending} className="mt-2">
        {isPending ? "נרשם..." : "הרשמה"}
      </Button>
    </form>
  );
}
