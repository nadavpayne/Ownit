import { ONLINE_PAYMENT_READY } from "@/lib/payments/enabled";
import { LEGAL_DETAILS } from "@/content/legal/config";

/** Until Grow is connected: how the payment is completed after the order. Renders nothing once card payment is online. */
export function OfflinePaymentNote() {
  if (ONLINE_PAYMENT_READY) return null;
  return (
    <p className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm leading-relaxed text-sky-900">
      <strong>איך משלמים:</strong> אחרי שליחת ההזמנה נציג Ownit יחזור אליכם תוך יום עסקים אחד להשלמת התשלום.
      שאלות על התשלום: {LEGAL_DETAILS.phone} או {LEGAL_DETAILS.privacyEmail}.
    </p>
  );
}
