"use client";

import { useRef, useState, useTransition } from "react";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { resendVerificationEmail } from "@/actions/auth";
import { Input, Label, ErrorText } from "@/components/ui/Field";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Button } from "@/components/ui/Button";
import { EmailCodeForm } from "@/components/auth/EmailCodeForm";
import { safeCallbackUrl } from "@/lib/safeRedirect";

// Error codes thrown in authorize() (lib/auth)
const ERROR_MESSAGES: Record<string, string> = {
  rate_limited: "יותר מדי ניסיונות התחברות. אפשר לנסות שוב בעוד 15 דקות.",
  email_not_verified: "החשבון עוד לא אושר. צריך להקליד את קוד האימות שנשלח במייל.",
};

/** Embedded (end of the add-business wizard), onSuccess replaces the redirect to ?callbackUrl=. */
export function LoginForm({ onSuccess, defaultEmail }: { onSuccess?: () => void; defaultEmail?: string } = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [codeSent, setCodeSent] = useState(false);
  // Kept in memory only until the code is confirmed, to sign in without retyping it
  const password = useRef("");
  const [isPending, startTransition] = useTransition();

  async function signInAndContinue(email: string) {
    const result = await signIn("credentials", { email, password: password.current, redirect: false });
    if (result?.error) {
      setError(ERROR_MESSAGES[result.code ?? ""] ?? "אימייל או סיסמה שגויים");
      if (result.code === "email_not_verified") setUnverifiedEmail(email);
      return;
    }
    password.current = "";
    if (onSuccess) {
      onSuccess();
      return;
    }
    router.push(safeCallbackUrl(searchParams.get("callbackUrl")));
    router.refresh();
  }

  if (unverifiedEmail && codeSent) {
    return (
      <EmailCodeForm
        email={unverifiedEmail}
        onVerified={async () => {
          setError(null);
          setCodeSent(false);
          setUnverifiedEmail(null);
          await signInAndContinue(unverifiedEmail);
        }}
      />
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        setError(null);
        setUnverifiedEmail(null);
        password.current = String(formData.get("password") ?? "");
        startTransition(async () => {
          await signInAndContinue(String(formData.get("email") ?? ""));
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
        <PasswordInput id="password" name="password" required autoComplete="current-password" />
      </div>

      <ErrorText>{error}</ErrorText>

      {unverifiedEmail && (
        <Button
          type="button"
          variant="outline"
          disabled={isPending}
          onClick={() =>
            startTransition(async () => {
              await resendVerificationEmail(unverifiedEmail);
              setError(null);
              setCodeSent(true);
            })
          }
        >
          שלחו לי קוד אימות למייל
        </Button>
      )}

      <Button type="submit" disabled={isPending} className="mt-2">
        {isPending ? "מתחבר..." : "התחברות"}
      </Button>
    </form>
  );
}
