"use client";

import { useState, type ReactNode } from "react";
import { DEFAULT_PLAN_ID, getPlan, type Plan } from "@/lib/plans";
import type { CardFields } from "@/lib/validations/payment";
import type { PayAndPublishResult } from "@/actions/checkout";
import type { PayResult } from "./PaymentForm";
import { PlanStep } from "./PlanStep";
import { PaymentStep } from "./PaymentStep";
import { CheckoutSuccess } from "./CheckoutSuccess";

export type CheckoutPayment = { planId: Plan["id"]; termsAccepted: boolean; card: CardFields };

export type CheckoutChoice = { planId: Plan["id"]; termsAccepted: boolean };
export const INITIAL_CHECKOUT_CHOICE: CheckoutChoice = { planId: DEFAULT_PLAN_ID, termsAccepted: false };

/**
 * The end of the add-business wizard: plan → payment → success. The wizard keeps the
 * plan and terms choice (form state only), so going back to the details loses nothing.
 * `publish` charges and saves the listing; it is the wizard's job to send the details.
 */
export function WizardCheckout({
  listingTitle,
  preview,
  choice,
  onChoiceChange,
  onBackToDetails,
  publish,
}: {
  listingTitle: string;
  preview: ReactNode;
  choice: CheckoutChoice;
  onChoiceChange: (choice: CheckoutChoice) => void;
  onBackToDetails: () => void;
  publish: (payment: CheckoutPayment) => Promise<PayAndPublishResult>;
}) {
  const [step, setStep] = useState<"plan" | "payment" | "done">("plan");
  const { planId, termsAccepted } = choice;
  const [published, setPublished] = useState<{ businessId: string; paidAt: Date } | null>(null);
  const plan = getPlan(planId)!;

  /** Moves between the screens and brings the new one into view. */
  function go(next: typeof step) {
    setStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function pay(card: CardFields): Promise<PayResult> {
    const result = await publish({ planId, termsAccepted, card });
    if (!result.success) return { ok: false, error: result.error, fieldErrors: result.fieldErrors };
    setPublished({ businessId: result.businessId, paidAt: new Date() });
    go("done");
    return { ok: true };
  }

  if (step === "done" && published) {
    return <CheckoutSuccess plan={plan} businessId={published.businessId} paidAt={published.paidAt} />;
  }

  if (step === "payment") {
    return <PaymentStep plan={plan} listingTitle={listingTitle} pay={pay} onBack={() => go("plan")} />;
  }

  return (
    <div>
      <p className="text-sm font-semibold text-brand-700">שלב אחרון</p>
      <h1 className="mt-1 text-2xl font-extrabold text-slate-900 md:text-3xl">בחר את מסלול הפרסום שלך</h1>
      <p className="mt-2 text-slate-600">המודעה תעלה לאוויר אחרי בדיקה קצרה של צוות Ownit.</p>
      <div className="mt-10">
        <PlanStep
          planId={planId}
          onPlanChange={(id) => onChoiceChange({ ...choice, planId: id })}
          accepted={termsAccepted}
          onAcceptedChange={(accepted) => onChoiceChange({ ...choice, termsAccepted: accepted })}
          preview={preview}
          onBack={onBackToDetails}
          onContinue={() => go("payment")}
        />
      </div>
    </div>
  );
}
