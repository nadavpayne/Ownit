"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { confirmEmail } from "@/actions/auth";
import { Button } from "@/components/ui/Button";
import type { ConfirmResult } from "@/lib/emailVerification";

const FAILURE_MESSAGES: Record<Exclude<ConfirmResult, "confirmed">, string> = {
  invalid: "הקישור לא תקין או שכבר השתמשו בו. אם החשבון כבר אושר — אפשר פשוט להתחבר.",
  expired: "פג תוקף הקישור. נסו להתחבר, ובעמוד ההתחברות תוכלו לבקש קוד אימות במקומו.",
};

export function ConfirmEmailButton({ token }: { token: string }) {
  const [result, setResult] = useState<ConfirmResult | null>(token ? null : "invalid");
  const [isPending, startTransition] = useTransition();

  if (result === "confirmed") {
    return (
      <div role="status" className="rounded-xl bg-emerald-50 px-5 py-5 text-emerald-900">
        <p className="text-lg font-bold">החשבון אושר!</p>
        <p className="mt-1 text-sm">אפשר להתחבר ולהתחיל.</p>
        <Link href="/login" className="mt-4 inline-block font-semibold text-brand-700 underline">
          להתחברות
        </Link>
      </div>
    );
  }

  if (result) {
    return (
      <div role="alert" className="rounded-xl bg-amber-50 px-5 py-5 text-amber-900">
        <p className="text-sm">{FAILURE_MESSAGES[result]}</p>
        <Link href="/login" className="mt-4 inline-block font-semibold text-brand-700 underline">
          להתחברות
        </Link>
      </div>
    );
  }

  return (
    <div>
      <p className="text-slate-600">לחצו על הכפתור כדי להפעיל את החשבון שלכם ב-Ownit.</p>
      <Button
        className="mt-6 w-full"
        disabled={isPending}
        onClick={() => startTransition(async () => setResult(await confirmEmail(token)))}
      >
        {isPending ? "מאשר..." : "אישור החשבון"}
      </Button>
    </div>
  );
}
