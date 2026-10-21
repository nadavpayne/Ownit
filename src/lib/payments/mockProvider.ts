import type { ChargeResult, PaymentProvider, SubscriptionCharge } from "./types";

/** The only card the mock accepts. Any other valid card is declined. */
export const MOCK_SUCCESS_CARD = "4580000000000000";

const PROCESSING_MS = 2000;

/** Simulates a provider: no network, nothing stored, approves only MOCK_SUCCESS_CARD. */
export const mockProvider: PaymentProvider = {
  id: "mock",
  async startSubscription(charge: SubscriptionCharge): Promise<ChargeResult> {
    await new Promise((resolve) => setTimeout(resolve, PROCESSING_MS));
    if (charge.card.number !== MOCK_SUCCESS_CARD) {
      return { ok: false, error: "העסקה נדחתה על ידי חברת האשראי. בדקו את פרטי הכרטיס או נסו כרטיס אחר." };
    }
    return { ok: true, transactionId: `mock_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}` };
  },
};
