"use client";

import { useState, type ReactNode } from "react";
import { leaveForPayment } from "@/lib/payments/leaveForPayment";
import { DEFAULT_PLAN, getPricingPlan, type PlanId } from "@/lib/pricing";
import type { StartCheckoutResult } from "@/actions/checkout";
import { InquiryPromise } from "./InquiryPromise";
import { PlanStep } from "./PlanStep";
import { CheckoutSuccess } from "./CheckoutSuccess";

/** What the seller chose on the plan screen; the wizard keeps it, so going back loses nothing. */
export type CheckoutChoice = { planId: PlanId; installments: number; termsAccepted: boolean };
// Starts at the most payments the plan allows, to match the monthly price on its card
export const INITIAL_CHECKOUT_CHOICE: CheckoutChoice = { planId: DEFAULT_PLAN, installments: getPricingPlan(DEFAULT_PLAN)!.maxInstallments, termsAccepted: false };

/**
 * The end of the add-business wizard: plan and order summary, then "לתשלום". `startCheckout`
 * saves the listing and starts its payment; it is the wizard's job to send the details.
 */
export function WizardCheckout({
  preview,
  choice,
  onChoiceChange,
  onBackToDetails,
  startCheckout,
  fastSlotsLeft,
  instagramFollowers,
}: {
  preview: ReactNode;
  choice: CheckoutChoice;
  onChoiceChange: (choice: CheckoutChoice) => void;
  onBackToDetails: () => void;
  startCheckout: (choice: CheckoutChoice) => Promise<StartCheckoutResult>;
  fastSlotsLeft?: number;
  instagramFollowers?: number | null;
}) {
  const [businessId, setBusinessId] = useState<string | null>(null);

  /** Saves and starts the payment: opens the provider's page when there is one, else the summary screen. */
  async function pay(): Promise<string | null> {
    const result = await startCheckout(choice);
    if (!result.success) return result.error;
    if (result.checkoutUrl) {
      leaveForPayment(result.checkoutUrl, result.businessId);
      return null;
    }
    setBusinessId(result.businessId);
    window.scrollTo({ top: 0, behavior: "smooth" });
    return null;
  }

  if (businessId) {
    return <CheckoutSuccess planId={choice.planId} installments={choice.installments} businessId={businessId} />;
  }

  return (
    <div>
      <p className="text-sm font-semibold text-brand-700">שלב אחרון</p>
      <h1 className="mt-1 text-2xl font-extrabold text-slate-900 md:text-3xl">בחר את מסלול הפרסום שלך ל-4&nbsp;חודשים</h1>
      <p className="mt-2 text-slate-600">משלמים מראש, בעד 4 תשלומים חודשיים. המודעה תעלה לאוויר אחרי התשלום ובדיקה קצרה של צוות Ownit.</p>
      <InquiryPromise className="mt-5" />
      <div className="mt-10">
        <PlanStep
          planId={choice.planId}
          installments={choice.installments}
          onPlanChange={(planId) => onChoiceChange({ ...choice, planId, installments: getPricingPlan(planId)!.maxInstallments })}
          onInstallmentsChange={(installments) => onChoiceChange({ ...choice, installments })}
          accepted={choice.termsAccepted}
          onAcceptedChange={(termsAccepted) => onChoiceChange({ ...choice, termsAccepted })}
          preview={preview}
          onBack={onBackToDetails}
          onPay={pay}
          fastSlotsLeft={fastSlotsLeft}
          instagramFollowers={instagramFollowers}
        />
      </div>
    </div>
  );
}
