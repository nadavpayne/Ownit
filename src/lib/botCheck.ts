// Cloudflare Turnstile bot check on the public forms (sign-up, buyer inquiry,
// FAQ question). Off until both keys are set — the honeypot field and the rate
// limits still apply without it. Keys: dash.cloudflare.com → Turnstile.
//   NEXT_PUBLIC_TURNSTILE_SITE_KEY  (browser)
//   TURNSTILE_SECRET_KEY            (server)

export const BOT_CHECK_FIELD = "cf-turnstile-response";
export const BOT_CHECK_ERROR = "בדיקת האבטחה לא הושלמה. המתינו רגע ונסו לשלוח שוב.";

export function isBotCheckEnabled(): boolean {
  return Boolean(process.env.TURNSTILE_SECRET_KEY && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);
}

/** True when the form passed the Turnstile check, or when the check isn't configured. */
export async function passesBotCheck(formData: FormData, ip: string): Promise<boolean> {
  if (!isBotCheckEnabled()) return true;
  const token = String(formData.get(BOT_CHECK_FIELD) ?? "");
  if (!token) return false;

  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY!, response: token, remoteip: ip }),
      signal: AbortSignal.timeout(8000),
    });
    const result = (await res.json()) as { success?: boolean };
    return result.success === true;
  } catch (error) {
    // Cloudflare unreachable: let the submission through rather than block real people
    console.error("[bot-check] verification request failed", error);
    return true;
  }
}
