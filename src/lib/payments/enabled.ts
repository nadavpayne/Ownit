// Paid packages are on everywhere: the add-business wizard asks for a package before publishing.
export const PAYMENTS_ENABLED = true;

// Whether card payments open online (Grow's hosted page). Until Grow is connected, an order is saved
// as "awaiting payment", the team collects it by phone, and an admin marks it paid
// (actions/billingAdmin.ts), which lets the listing be approved.
export const ONLINE_PAYMENT_READY = false;
