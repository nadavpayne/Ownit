"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { resendVerificationEmail, verifyEmailCode } from "@/actions/auth";
import { ErrorText, Label } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";

/**
 * The 5-digit code from the sign-up email, typed right here on the site.
 * onVerified runs once the account is confirmed (the caller signs the user in).
 */
export function EmailCodeForm({ email, onVerified }: { email: string; onVerified: () => Promise<void> }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [resent, setResent] = useState(false);
  const [isPending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  // It replaces a long form, so the page is usually scrolled past its top
  useEffect(() => {
    formRef.current?.scrollIntoView({ block: "start" });
  }, []);

  function submit(value: string) {
    setError(null);
    startTransition(async () => {
      const result = await verifyEmailCode(email, value);
      if (!result.success) {
        setError(result.error);
        return;
      }
      await onVerified();
    });
  }

  return (
    <form
      ref={formRef}
      onSubmit={(e) => {
        e.preventDefault();
        submit(code);
      }}
      className="flex scroll-mt-24 flex-col gap-4"
    >
      <div className="rounded-xl bg-emerald-50 px-5 py-4 text-emerald-900">
        <p className="text-lg font-bold">שלחנו לכם קוד במייל</p>
        <p className="mt-1 text-sm">
          הקלידו כאן את 5 הספרות שנשלחו אל{" "}
          <span dir="ltr" className="font-semibold">
            {email}
          </span>
        </p>
      </div>

      <div>
        <Label htmlFor="email-code">
          קוד אימות
        </Label>
        <input
          id="email-code"
          name="code"
          value={code}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "").slice(0, 5);
            setCode(digits);
            // Typing (or pasting) the fifth digit submits on its own
            if (digits.length === 5 && !isPending) submit(digits);
          }}
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{5}"
          maxLength={5}
          required
          autoFocus
          dir="ltr"
          placeholder="•••••"
          className="h-16 w-full rounded-xl border border-slate-300 bg-white text-center text-3xl font-bold tracking-[0.5em] text-slate-900 placeholder:text-slate-300 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
        />
      </div>

      <ErrorText>{error}</ErrorText>

      <Button type="submit" loading={isPending} disabled={code.length !== 5}>
        {isPending ? "בודק..." : "אישור"}
      </Button>

      <p className="text-center text-sm text-slate-600">
        {resent ? (
          "שלחנו קוד חדש. הוא בתוקף ל-30 דקות."
        ) : (
          <>
            לא קיבלתם? בדקו בספאם, או{" "}
            <button
              type="button"
              className="font-semibold text-brand-600 hover:underline"
              disabled={isPending}
              onClick={() =>
                startTransition(async () => {
                  await resendVerificationEmail(email);
                  setCode("");
                  setError(null);
                  setResent(true);
                })
              }
            >
              שלחו לי קוד חדש
            </button>
          </>
        )}
      </p>
    </form>
  );
}
