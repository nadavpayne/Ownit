"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { markListingPaid } from "@/actions/billingAdmin";
import { Button } from "@/components/ui/Button";
import { getPricingPlan, installmentsLabel } from "@/lib/pricing";
import { formatPrice } from "@/lib/format";

export type BillingInfo = {
  tier: string;
  billingStatus: string;
  planAmount: number | null;
  planInstallments: number | null;
  planEndsAt: Date | null;
};

const STATUS_LABELS: Record<string, string> = {
  pending: "ממתין לתשלום",
  failed: "התשלום נכשל",
  paid: "שולם",
};

/** Admin box line: the package ordered for this listing, its payment status, and "סומן כשולם" while it waits. */
export function BillingAdminLine({ businessId, billing }: { businessId: string; billing: BillingInfo }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  if (billing.billingStatus === "legacy_free") return null;

  const plan = getPricingPlan(billing.tier);
  const waiting = billing.billingStatus === "pending" || billing.billingStatus === "failed";
  const parts = [
    `חבילה: ${plan?.name ?? billing.tier}`,
    billing.planAmount != null && formatPrice(billing.planAmount),
    billing.planInstallments && installmentsLabel(billing.planInstallments),
    STATUS_LABELS[billing.billingStatus],
    billing.planEndsAt && `עד ${billing.planEndsAt.toLocaleDateString("he-IL", { timeZone: "Asia/Jerusalem" })}`,
  ].filter(Boolean);

  /** Records the payment collected by phone, then reloads the page so approval opens up. */
  function markPaid() {
    if (!window.confirm("לסמן שהתשלום על החבילה התקבל? תקופת 120 הימים תתחיל עכשיו.")) return;
    setError(null);
    startTransition(async () => {
      const result = await markListingPaid(businessId);
      if (!result.success) setError(result.error);
      else router.refresh();
    });
  }

  return (
    <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
      <span className={waiting ? "font-semibold text-amber-800" : "text-slate-700"}>{parts.join(" · ")}</span>
      {waiting && (
        <Button variant="outline" loading={isPending} onClick={markPaid}>
          {isPending ? "שומר..." : "סמן כשולם"}
        </Button>
      )}
      {error && <p role="alert" className="w-full text-red-700">{error}</p>}
    </div>
  );
}
