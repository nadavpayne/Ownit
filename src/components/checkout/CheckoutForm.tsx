"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getPricingPlan, goLiveText, type PlanId } from "@/lib/pricing";
import { Button } from "@/components/ui/Button";
import { ErrorText } from "@/components/ui/Field";
import { OrderSummary } from "./OrderSummary";
import { RefundConsent } from "./RefundConsent";
import { OfflinePaymentNote } from "./OfflinePaymentNote";
import { PaymentBadges } from "./PaymentBadges";

/**
 * /checkout: the order summary for one package and the required consent.
 * A package pays for a listing, so "המשך" opens the add-business wizard with this package chosen;
 * the order itself is placed on the wizard's last step (actions/checkout.ts).
 */
export function CheckoutForm({ planId }: { planId: PlanId }) {
  const router = useRouter();
  const plan = getPricingPlan(planId)!;
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Goes on to the listing details, unless the consent box is empty. */
  function proceed() {
    if (!accepted) {
      setError("יש לאשר את התקנון ואת מדיניות הביטולים כדי להמשיך");
      return;
    }
    router.push(`/add-business?plan=${plan.id}`);
  }

  return (
    <div className="space-y-5">
      {/* The number of payments is chosen with the order, on the wizard's last step */}
      <OrderSummary plan={plan} installments={1} />
      <p className="text-sm text-slate-600">{goLiveText(plan)}</p>
      <OfflinePaymentNote />
      <RefundConsent
        checked={accepted}
        onChange={(checked) => {
          setAccepted(checked);
          setError(null);
        }}
      />
      <ErrorText>{error}</ErrorText>
      <Button onClick={proceed} className="w-full">
        המשך לפרטי העסק
      </Button>
      <PaymentBadges className="justify-center" />
    </div>
  );
}
