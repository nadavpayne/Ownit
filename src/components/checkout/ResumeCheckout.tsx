"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { StartCheckoutResult } from "@/actions/checkout";
import { WizardCheckout, type CheckoutChoice } from "./WizardCheckout";

/** The wizard's plan step for a listing that is already saved: nothing is sent again, only the plan. */
export function ResumeCheckout({
  businessId,
  initialChoice,
  preview,
  fastSlotsLeft,
  instagramFollowers,
}: {
  businessId: string;
  initialChoice: CheckoutChoice;
  preview: ReactNode;
  fastSlotsLeft: number;
  instagramFollowers: number | null;
}) {
  const router = useRouter();
  const [choice, setChoice] = useState(initialChoice);

  async function startCheckout({ planId, installments, termsAccepted }: CheckoutChoice): Promise<StartCheckoutResult> {
    const body = new FormData();
    body.set("planId", planId);
    body.set("installments", String(installments));
    body.set("termsAccepted", String(termsAccepted));
    try {
      const response = await fetch(`/api/listings/${businessId}/checkout`, { method: "POST", body, signal: AbortSignal.timeout(30_000) });
      return (await response.json()) as StartCheckoutResult;
    } catch (error) {
      console.error("Opening the payment failed", error);
      return { success: false, error: "לא הצלחנו לפתוח את התשלום. המודעה שמורה, אפשר לנסות שוב." };
    }
  }

  return (
    <WizardCheckout
      choice={choice}
      onChoiceChange={setChoice}
      onBackToDetails={() => router.push(`/my-businesses/${businessId}/edit`)}
      startCheckout={startCheckout}
      fastSlotsLeft={fastSlotsLeft}
      instagramFollowers={instagramFollowers}
      preview={preview}
    />
  );
}
