"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { resetPassword } from "@/actions/auth";
import { Label, ErrorText } from "@/components/ui/Field";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Button } from "@/components/ui/Button";

export function ResetPasswordForm({ token }: { token: string }) {
  const [error, setError] = useState<string | null>(token ? null : "הקישור לא תקין. אפשר לבקש קישור חדש.");
  const [linkFailed, setLinkFailed] = useState(!token);
  const [done, setDone] = useState(false);
  const [isPending, startTransition] = useTransition();

  if (done) {
    return (
      <div role="status" className="rounded-xl bg-emerald-50 px-5 py-5 text-emerald-900">
        <p className="text-lg font-bold">הסיסמה עודכנה</p>
        <p className="mt-1 text-sm">אפשר להתחבר עם הסיסמה החדשה.</p>
        <Link href="/login" className="mt-4 inline-block font-semibold text-brand-700 underline">
          להתחברות
        </Link>
      </div>
    );
  }

  if (linkFailed) {
    return (
      <div role="alert" className="rounded-xl bg-amber-50 px-5 py-5 text-amber-900">
        <p className="text-sm">{error}</p>
        <Link href="/forgot-password" className="mt-4 inline-block font-semibold text-brand-700 underline">
          לבקשת קישור חדש
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const password = String(formData.get("password") ?? "");
        if (password !== String(formData.get("confirmPassword") ?? "")) {
          setError("הסיסמאות לא זהות");
          return;
        }
        setError(null);
        startTransition(async () => {
          const result = await resetPassword(token, password);
          if (result.success) {
            setDone(true);
            return;
          }
          setError(result.error);
          if (result.reason) setLinkFailed(true);
        });
      }}
      className="flex flex-col gap-4"
    >
      <div>
        <Label htmlFor="password" required>סיסמה חדשה</Label>
        <PasswordInput id="password" name="password" required minLength={8} maxLength={72} autoComplete="new-password" />
        <p className="mt-1 text-xs text-slate-500">לפחות 8 תווים</p>
      </div>
      <div>
        <Label htmlFor="confirmPassword" required>אימות הסיסמה</Label>
        <PasswordInput id="confirmPassword" name="confirmPassword" required minLength={8} maxLength={72} autoComplete="new-password" />
      </div>

      <ErrorText>{error}</ErrorText>

      <Button type="submit" disabled={isPending} className="mt-2">
        {isPending ? "שומר..." : "שמירת הסיסמה החדשה"}
      </Button>
    </form>
  );
}
