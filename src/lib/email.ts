import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

export async function sendEmail(to: string, subject: string, html: string) {
  if (!resend) {
    console.warn(`[email] RESEND_API_KEY not set — skipping email to ${to}: ${subject}`);
    return;
  }

  await resend.emails.send({
    from: process.env.EMAIL_FROM || "Ownit <onboarding@resend.dev>",
    to,
    subject,
    html,
  });
}
