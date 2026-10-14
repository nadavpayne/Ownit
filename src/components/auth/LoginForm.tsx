"use client";

import { useState, useTransition } from "react";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { resendVerificationEmail } from "@/actions/auth";
import { Input, Label, ErrorText } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { safeCallbackUrl } from "@/lib/safeRedirect";

// Error codes thrown in authorize() (lib/auth)
const ERROR_MESSAGES: Record<string, string> = {
  rate_limited: "יותר מדי ניסיונות התחברות. אפשר לנסות שוב בעוד 15 דקות.",
  email_not_verified: "החשבון עוד לא אושר. לחצו על הקישור שנשלח אליכם במייל ההרשמה.",
};

/** Embedded (end of the add-business wizard), onSuccess replaces the redirect to ?callbackUrl=. */
export function LoginForm({ onSuccess, defaultEmail }: { onSuccess?: () => void; defaultEmail?: string } = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [resent, setResent] = useState(false);
  const [isPending, startTransition] = useTransition();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        setError(null);
        setUnverifiedEmail(null);
        setResent(false);
        startTransition(async () => {
          const result = await signIn("credentials", {
            email: formData.get("email"),
            password: formData.get("password"),
            redirect: false,
          });
          if (result?.error) {
            setError(ERROR_MESSAGES[result.code ?? ""] ?? "אימייל או סיסמה שגויים");
            if (result.code === "email_not_verified") setUnverifiedEmail(String(formData.get("email") ?? ""));
            return;
          }
          if (onSuccess) {
            onSuccess();
            return;
          }
          router.push(safeCallbackUrl(searchParams.get("callbackUrl")));
          router.refresh();
        });
      }}
      className="flex flex-col gap-4"
    >
      <div>
        <Label htmlFor="email" required>אימייל</Label>
        <Input id="email" name="email" type="email" required autoComplete="email" defaultValue={defaultEmail} />
      </div>

      <div>
        <div className="flex items-baseline justify-between gap-3">
          <Label htmlFor="password" required>סיסמה</Label>
          <Link href="/forgot-password" className="text-sm font-semibold text-brand-600 hover:underline">
            שכחתי סיסמה
          </Link>
        </div>
        <Input id="password" name="password" type="password" required autoComplete="current-password" />
      </div>

      <ErrorText>{error}</ErrorText>

      {unverifiedEmail && (
        <p className="text-sm text-slate-600">
          {resent ? (
            "שלחנו קישור חדש. הוא בתוקף ל-24 שעות."
          ) : (
            <button
              type="button"
              className="font-semibold text-brand-600 hover:underline"
              onClick={() => startTransition(async () => {
                await resendVerificationEmail(unverifiedEmail);
                setResent(true);
              })}
            >
              שלחו לי את קישור האישור שוב
            </button>
          )}
        </p>
      )}

      <Button type="submit" disabled={isPending} className="mt-2">
        {isPending ? "מתחבר..." : "התחברות"}
      </Button>
    </form>
  );
}
