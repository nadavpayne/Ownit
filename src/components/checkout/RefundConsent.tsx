"use client";

import Link from "next/link";

const LINK = "font-semibold text-brand-700 underline underline-offset-2";

/** The required box before paying: the terms, the refund policy, and that the payment is not refunded. */
export function RefundConsent({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex items-start gap-2 text-sm text-slate-700">
      <input
        type="checkbox"
        required
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600"
      />
      <span>
        קראתי ואני מסכים/ה ל
        <Link href="/terms" target="_blank" className={LINK}>
          תקנון
        </Link>{" "}
        ול
        <Link href="/refund-policy" target="_blank" className={LINK}>
          מדיניות הביטולים
        </Link>
        , וידוע לי שהתשלום אינו מוחזר
      </span>
    </label>
  );
}
