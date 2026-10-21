// The payment-provider boundary. Everything else in the app talks to a PaymentProvider,
// so connecting Tranzila / Cardcom / iCredit / Meshulam means writing one new file
// that implements this interface and selecting it in ./index.ts.

/** Card details as typed by the seller. Passed straight to the provider and never stored. */
export type CardInput = {
  number: string; // digits only
  expMonth: number; // 1–12
  expYear: number; // four digits
  cvv: string;
  holderName: string;
  holderId: string; // Israeli ID number (ת"ז), digits only
};

export type SubscriptionCharge = {
  /** Our id for this charge, so the provider's records can be matched back to it */
  reference: string;
  /** ₪, VAT included */
  monthlyAmount: number;
  /** Months the seller is committed to; billing continues monthly after that while auto-renew is on */
  months: number;
  description: string;
  card: CardInput;
};

export type ChargeResult =
  | { ok: true; transactionId: string }
  | { ok: false; error: string }; // Hebrew, safe to show the seller

export interface PaymentProvider {
  /** Which provider took the payment, e.g. "mock", "cardcom" */
  readonly id: string;
  /**
   * Charges the first month and sets up the monthly recurring charge (standing order /
   * card token) at the provider. Must not throw for a declined card: return { ok: false }.
   */
  startSubscription(charge: SubscriptionCharge): Promise<ChargeResult>;
}
