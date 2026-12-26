"use client";

import { useState } from "react";
import { retryCheckout } from "@/actions/checkout";
import { leaveForPayment } from "@/lib/payments/leaveForPayment";

/** "לנסות שוב": opens a new payment page for the same order. */
export function RetryPaymentButton({ businessId, className }: { businessId: string; className: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function retry() {
    setBusy(true);
    setError(null);
    const result = await retryCheckout(businessId);
    if (result.success && result.checkoutUrl) return leaveForPayment(result.checkoutUrl, businessId);
    setError(result.success ? "התשלום המקוון לא זמין כרגע. נחזור אליך עם קישור לתשלום." : result.error);
    setBusy(false);
  }

  return (
    <div>
      <button type="button" onClick={retry} disabled={busy} className={`${className} w-full disabled:opacity-60 sm:w-auto`}>
        {busy ? "פותח את התשלום..." : "לנסות שוב"}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
