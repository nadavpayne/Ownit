import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

// Re-exported so existing imports keep working; the function itself has no
// server-only dependencies and lives in lib/html for client-side previews.
export { escapeHtml } from "@/lib/html";

export type SendEmailResult = { sent: true } | { sent: false; reason: "not-configured" | "failed" };

export function isEmailConfigured(): boolean {
  return resend !== null;
}

/** Where admin notifications and copies go. ADMIN_LEADS_EMAIL is the older name, still honoured. */
export function adminEmail(): string | null {
  return process.env.ADMIN_EMAIL || process.env.ADMIN_LEADS_EMAIL || null;
}

/**
 * Sends an email through Resend. Never throws: callers that care (e.g. forwarding
 * a lead) check `sent`; fire-and-forget callers can ignore the result.
 * Note that Resend reports failures in the response rather than by throwing.
 */
export async function sendEmail(
  to: string,
  subject: string,
  html: string,
  options: { replyTo?: string; bcc?: string } = {}
): Promise<SendEmailResult> {
  if (!resend) {
    console.warn(`[email] RESEND_API_KEY not set — skipping email to ${to}: ${subject}`);
    return { sent: false, reason: "not-configured" };
  }

  try {
    const { error } = await resend.emails.send({
      from: process.env.EMAIL_FROM || "Ownit <onboarding@resend.dev>",
      to,
      subject,
      html,
      replyTo: options.replyTo,
      bcc: options.bcc,
    });
    if (error) {
      console.error(`[email] Resend rejected email to ${to}: ${error.message}`);
      return { sent: false, reason: "failed" };
    }
    return { sent: true };
  } catch (err) {
    console.error(`[email] sending to ${to} failed`, err);
    return { sent: false, reason: "failed" };
  }
}
