"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { requestPasswordReset } from "@/actions/auth";
import { Input, Label } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";

export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (sentTo) {
    return (
      <div role="status" className="rounded-xl bg-emerald-50 px-5 py-5 text-emerald-900">
        <p className="text-lg font-bold">בדקו את תיבת המייל</p>
        <p className="mt-1 text-sm">
          אם קיים חשבון עם הכתובת <span dir="ltr" className="font-semibold">{sentTo}</span>, שלחנו אליו קישור לבחירת סיסמה חדשה. הקישור בתוקף לשעה. לא הגיע? בדקו גם בתיקיית הספאם.
        </p>
        <Link href="/login" className="mt-4 inline-block font-semibold text-brand-700 underline">
          חזרה להתחברות
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
        startTransition(async () => {
          await requestPasswordReset(email);
          setSentTo(email);
        });
      }}
      className="flex flex-col gap-4"
    >
      <div>
        <Label htmlFor="email" required>אימייל</Label>
        <Input id="email" name="email" type="email" required autoComplete="email" maxLength={200} />
      </div>
      <Button type="submit" disabled={isPending} className="mt-2">
        {isPending ? "שולח..." : "שלחו לי קישור לאיפוס"}
      </Button>
    </form>
  );
}
