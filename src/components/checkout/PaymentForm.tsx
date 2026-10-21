"use client";

import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { ErrorText, Input, Label } from "@/components/ui/Field";
import type { CardFieldErrors, CardFields } from "@/lib/validations/payment";

/** "4580000000000000" → "4580 0000 0000 0000" while typing. */
const groupCardNumber = (v: string) => v.replace(/\D/g, "").slice(0, 19).replace(/(\d{4})(?=\d)/g, "$1 ");
/** "1228" → "12/28" while typing. */
const formatExpiry = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};

const EMPTY: CardFields = { number: "", expiry: "", cvv: "", holderName: "", holderId: "" };

export type PayResult = { ok: true } | { ok: false; error: string; fieldErrors?: CardFieldErrors };

/**
 * The card form. `pay` sends the card once (the wizard's payment action); the card
 * lives only in this component's state and is never kept anywhere else.
 */
export function PaymentForm({ amountLabel, pay }: { amountLabel: string; pay: (card: CardFields) => Promise<PayResult> }) {
  const [fields, setFields] = useState<CardFields>(EMPTY);
  const [fieldErrors, setFieldErrors] = useState<CardFieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  // Blocks a second submit before React re-renders the disabled button
  const inFlight = useRef(false);

  const set = (key: keyof CardFields, value: string) => {
    setFields((f) => ({ ...f, [key]: value }));
    setFieldErrors((e) => ({ ...e, [key]: undefined }));
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    setError(null);
    startTransition(async () => {
      try {
        const result = await pay(fields);
        if (result.ok) {
          setFields(EMPTY);
          return; // keep the form locked; the wizard shows the success screen
        }
        setError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        // Clear what shouldn't linger after a decline
        setFields((f) => ({ ...f, cvv: "" }));
      } catch {
        setError("לא הצלחנו להשלים את התשלום. בדקו את החיבור ונסו שוב.");
      }
      inFlight.current = false;
    });
  }

  const field = (key: keyof CardFields, label: string, props: React.InputHTMLAttributes<HTMLInputElement>, format?: (v: string) => string) => (
    <div>
      <Label htmlFor={`card-${key}`} required>{label}</Label>
      <Input
        id={`card-${key}`}
        value={fields[key]}
        onChange={(e) => set(key, format ? format(e.target.value) : e.target.value)}
        aria-invalid={!!fieldErrors[key]}
        disabled={isPending}
        required
        {...props}
      />
      <ErrorText>{fieldErrors[key]}</ErrorText>
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {field("number", "מספר כרטיס", { inputMode: "numeric", autoComplete: "cc-number", dir: "ltr", placeholder: "0000 0000 0000 0000", className: "text-left" }, groupCardNumber)}
      <div className="grid grid-cols-2 gap-4">
        {field("expiry", "תוקף", { inputMode: "numeric", autoComplete: "cc-exp", dir: "ltr", placeholder: "MM/YY", className: "text-left" }, formatExpiry)}
        {field("cvv", "CVV", { inputMode: "numeric", autoComplete: "cc-csc", dir: "ltr", maxLength: 4, placeholder: "123", className: "text-left" }, (v) => v.replace(/\D/g, ""))}
      </div>
      {field("holderName", "שם בעל הכרטיס", { autoComplete: "cc-name" })}
      {field("holderId", "תעודת זהות של בעל הכרטיס", { inputMode: "numeric", dir: "ltr", maxLength: 9, className: "text-left" }, (v) => v.replace(/\D/g, ""))}

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </p>
      )}

      <Button type="submit" disabled={isPending} aria-busy={isPending} className="w-full py-4 text-base">
        {isPending ? (
          <>
            <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            מעבד את התשלום...
          </>
        ) : (
          `תשלום ${amountLabel}`
        )}
      </Button>
      <p className="flex items-center justify-center gap-1.5 text-xs text-slate-500">
        <span aria-hidden="true">🔒</span>
        פרטי הכרטיס מועברים לחברת הסליקה בלבד ואינם נשמרים אצלנו
      </p>
    </form>
  );
}
