// Paid packages are on everywhere: the add-business wizard asks for a package before publishing.
export const PAYMENTS_ENABLED = true;

// Card payments open online on Cardcom's hosted page (lib/payments/cardcom.ts). The page opens only when
// CARDCOM_TERMINAL_NUMBER and CARDCOM_API_NAME are Cloudflare Worker secrets; without them an order is saved as
// "awaiting payment" and an admin marks it paid (actions/billingAdmin.ts). Set this back to false to
// show the offline wording again.
export const ONLINE_PAYMENT_READY = true;
