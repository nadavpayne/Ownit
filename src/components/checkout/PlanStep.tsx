"use client";

import { useState, type ReactNode } from "react";
import { getPricingPlan, type PlanId } from "@/lib/pricing";
import { Button } from "@/components/ui/Button";
import { ErrorText } from "@/components/ui/Field";
import { PlanPicker } from "./PlanPicker";
import { OrderSummary } from "./OrderSummary";
import { RefundConsent } from "./RefundConsent";
import { OfflinePaymentNote } from "./OfflinePaymentNote";
import { PaymentBadges } from "./PaymentBadges";
import { ONLINE_PAYMENT_READY } from "@/lib/payments/enabled";

/**
 * The add-business wizard's last step: pick a plan and the number of payments, see the
 * listing preview and the order summary, accept the terms, go to payment. The wizard owns
 * the state, so going back and forth keeps the choice. `preview` is the listing card.
 */
export function PlanStep({
  planId,
  installments,
  onPlanChange,
  onInstallmentsChange,
  accepted,
  onAcceptedChange,
  preview,
  onBack,
  onPay,
  fastSlotsLeft,
  instagramFollowers,
}: {
  planId: PlanId;
  installments: number;
  onPlanChange: (plan: PlanId) => void;
  onInstallmentsChange: (installments: number) => void;
  accepted: boolean;
  onAcceptedChange: (accepted: boolean) => void;
  preview: ReactNode;
  onBack: () => void;
  /** Saves the listing and starts the payment; resolves to an error message, or null */
  onPay: () => Promise<string | null>;
  /** No מכירה מהירה slot is free */
  fastSlotsLeft?: number;
  /** Shown beside the Instagram benefits; null hides it */
  instagramFollowers?: number | null;
}) {
  const [error, setError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const plan = getPricingPlan(planId)!;

  /** Checks the terms box, then hands over to the payment. */
  async function pay() {
    if (!accepted) {
      setError("יש לאשר את התקנון ואת מדיניות הביטולים כדי להמשיך");
      return;
    }
    setPaying(true);
    setError(null);
    try {
      setError(await onPay());
    } catch (error) {
      console.error(error);
      setError("משהו השתבש והמודעה לא נשלחה. הפרטים והתמונות עדיין כאן, אפשר לנסות שוב.");
    } finally {
      // Whatever happens, the button never stays on "שומר..."
      setPaying(false);
    }
  }

  return (
    <div className="space-y-8">
      <PlanPicker selected={planId} onSelect={onPlanChange} fastSlotsLeft={fastSlotsLeft} instagramFollowers={instagramFollowers} />

      <div className="grid gap-6 md:grid-cols-2">
        <section>
          <h2 className="mb-3 text-base font-bold text-slate-900">כך המודעה שלך תופיע באתר</h2>
          {/* A preview, not a link: clicks inside it do nothing */}
          <div className="pointer-events-none max-w-sm select-none" aria-hidden="true">
            {preview}
          </div>
        </section>
        <div className="space-y-4">
          <OrderSummary plan={plan} installments={installments} onInstallmentsChange={onInstallmentsChange} />
          <RefundConsent
            checked={accepted}
            onChange={(checked) => {
              onAcceptedChange(checked);
              setError(null);
            }}
          />
          <OfflinePaymentNote />
          <ErrorText>{error}</ErrorText>
        </div>
      </div>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <Button variant="outline" onClick={onBack} disabled={paying}>
          חזרה לעריכת פרטי העסק
        </Button>
        <div className="flex flex-col items-stretch gap-2 sm:items-end">
          <Button onClick={pay} disabled={paying} className="sm:min-w-56">
            {paying ? "שומר..." : plan.price === 0 ? "פרסום המודעה" : ONLINE_PAYMENT_READY ? "לתשלום" : "שליחת ההזמנה"}
          </Button>
          <PaymentBadges className="justify-center sm:justify-end" />
        </div>
      </div>
    </div>
  );
}
