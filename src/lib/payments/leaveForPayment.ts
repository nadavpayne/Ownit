/** The saved listing's own plan-and-payment screen (app/checkout/pay). */
export const payPath = (businessId: string) => `/checkout/pay?listing=${encodeURIComponent(businessId)}`;

/**
 * Browser only: opens the provider's payment page so that the back button returns to the plan screen of
 * the saved listing. Without this, "back" reopened an empty add-business form (found on an iPhone, 26.12.2026).
 */
export function leaveForPayment(checkoutUrl: string, businessId: string) {
  window.history.replaceState(null, "", payPath(businessId));
  // Safari often brings back the page as it was left, not the address: load the plan screen then too
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) window.location.reload();
  });
  window.location.assign(checkoutUrl);
}
