import { mockProvider } from "./mockProvider";
import type { PaymentProvider } from "./types";

/**
 * The provider in use. Only the mock exists for now; a real one replaces it here
 * (with its keys read from environment variables, never from the code).
 */
export function getPaymentProvider(): PaymentProvider {
  // Never let the mock take payments on a deployed site
  if (process.env.VERCEL_ENV === "production") {
    throw new Error("No real payment provider is configured");
  }
  return mockProvider;
}

export type { CardInput, ChargeResult, PaymentProvider } from "./types";
