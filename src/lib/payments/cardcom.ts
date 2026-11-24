// Server code only. Cardcom's hosted payment page ("Low Profile", API v11): the card is typed on
// Cardcom's page, never on Ownit, so no card number ever reaches this app or its database.
// Credentials come from the environment only (Vercel → Environment Variables), never from code:
//   CARDCOM_TERMINAL_NUMBER – the terminal ("מספר מסוף")
//   CARDCOM_API_NAME        – the key's API Name (Cardcom → הגדרות → ממשקים ומפתחות)
// The API Password is not needed: it is only for refunds and cancellations.

const API = "https://secure.cardcom.solutions/api/v11/LowProfile";
const BAD_CREDENTIALS = 603; // "שם משתמש או סיסמה שגויים"

type Config = { TerminalNumber: number; ApiName: string };

/** The terminal and API name from the environment, or null when Cardcom isn't set up. */
function config(): Config | null {
  const terminal = Number(process.env.CARDCOM_TERMINAL_NUMBER);
  const apiName = process.env.CARDCOM_API_NAME?.trim();
  return Number.isInteger(terminal) && terminal > 0 && apiName ? { TerminalNumber: terminal, ApiName: apiName } : null;
}

/** Whether online card payment can open (both environment variables are set). */
export const cardcomConfigured = () => config() !== null;

/** POSTs to a Low Profile endpoint and returns its JSON. Throws on a network or HTTP error. */
async function call<T>(endpoint: "Create" | "GetLpResult", body: object): Promise<T> {
  const cfg = config();
  if (!cfg) throw new Error("Cardcom is not configured");
  const res = await fetch(`${API}/${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...cfg, ...body }),
    cache: "no-store",
  });
  // Cardcom answers its own errors (bad credentials, unknown page) with a 4xx and a JSON ResponseCode
  const json = (await res.json().catch(() => null)) as T | null;
  if (!json) throw new Error(`Cardcom ${endpoint} HTTP ${res.status}`);
  return json;
}

export type PaymentPageRequest = {
  orderId: string; // comes back as ReturnValue
  amount: number; // ₪, VAT included
  installments: number; // fixed: the seller already chose it on Ownit
  productName: string;
  customer: { name: string; email: string; phone?: string | null };
  successUrl: string;
  failedUrl: string;
  webhookUrl: string;
};

/** Opens a Cardcom payment page for one order and returns the URL to send the buyer to. */
export async function createPaymentPage(req: PaymentPageRequest): Promise<{ url: string; lowProfileId: string }> {
  const res = await call<{ ResponseCode: number; Description?: string; Url?: string; LowProfileId?: string }>("Create", {
    Operation: "ChargeOnly",
    ReturnValue: req.orderId,
    Amount: req.amount,
    ISOCoinId: 1,
    Language: "he",
    ProductName: req.productName,
    SuccessRedirectUrl: req.successUrl,
    FailedRedirectUrl: req.failedUrl,
    CancelRedirectUrl: req.failedUrl,
    WebHookUrl: req.webhookUrl,
    // The installment count is locked to the seller's choice on Ownit
    AdvancedDefinition: { MinNumOfPayments: req.installments, MaxNumOfPayments: req.installments },
    UIDefinition: {
      CardOwnerNameValue: req.customer.name,
      CardOwnerEmailValue: req.customer.email,
      ...(req.customer.phone ? { CardOwnerPhoneValue: req.customer.phone } : {}),
    },
    // Cardcom issues the receipt / tax invoice (type per the account's settings) and emails it
    Document: {
      Name: req.customer.name,
      Email: req.customer.email,
      IsSendByEmail: true,
      Products: [{ Description: req.productName, UnitCost: req.amount, Quantity: 1 }],
    },
  });
  if (res.ResponseCode !== 0 || !res.Url || !res.LowProfileId) {
    throw new Error(`Cardcom Create failed: ${res.ResponseCode} ${res.Description ?? ""}`);
  }
  return { url: res.Url, lowProfileId: res.LowProfileId };
}

export type PaymentResult = {
  paid: boolean;
  orderId: string | null;
  amount: number | null;
  terminal: number | null;
  transactionId: number | null;
};

/**
 * Asks Cardcom, server to server, what happened on a payment page. The webhook's own body is never
 * trusted: anyone can POST to the webhook URL, but only Cardcom can answer this call.
 */
export async function getPaymentResult(lowProfileId: string): Promise<PaymentResult> {
  const res = await call<{
    ResponseCode: number;
    TerminalNumber?: number;
    ReturnValue?: string;
    TranzactionId?: number;
    TranzactionInfo?: { ResponseCode: number; Amount: number } | null;
  }>("GetLpResult", { LowProfileId: lowProfileId });
  // Wrong terminal or API name: our setup is broken, not the payment, so fail loudly (the webhook answers 500 and Cardcom retries)
  if (res.ResponseCode === BAD_CREDENTIALS) throw new Error("Cardcom rejected the terminal / API name");
  const tx = res.TranzactionInfo;
  return {
    paid: res.ResponseCode === 0 && tx?.ResponseCode === 0,
    orderId: res.ReturnValue ?? null,
    amount: tx?.Amount ?? null,
    terminal: res.TerminalNumber ?? null,
    transactionId: res.TranzactionId ?? null,
  };
}

/** The terminal this app charges on, to check a result belongs to it. */
export const cardcomTerminal = () => config()?.TerminalNumber ?? null;
