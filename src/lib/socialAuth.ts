import { prisma } from "@/lib/prisma";

// Google / Apple sign-in. There's no Auth.js adapter (our User model has its own
// field names), so finding, linking and creating users for a provider account
// happens here, called from the signIn and jwt callbacks in lib/auth.ts.

export type SocialProvider = "google" | "apple";

/**
 * Providers whose credentials are set. The login and register pages only show
 * these buttons, so nothing appears on the site until the env vars exist.
 */
export const SOCIAL_PROVIDERS: Record<SocialProvider, boolean> = {
  google: !!(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET),
  apple: !!(process.env.AUTH_APPLE_ID && process.env.AUTH_APPLE_SECRET),
};

export const SOCIAL_PROVIDER_LABELS: Record<SocialProvider, string> = { google: "Google", apple: "Apple" };

/** Codes in /login?error=, shown as Hebrew messages by SocialButtons */
export type SocialSignInError = "email_exists" | "email_unverified" | "no_email";

type SocialSignInInput = {
  provider: string;
  providerAccountId: string;
  type: string;
  email: string | null | undefined;
  /** From the provider's ID token: Google sends a boolean, Apple sometimes the string "true" */
  emailVerified: unknown;
  name: string | null | undefined;
};

/**
 * Decides whether a Google / Apple sign-in may go ahead, and makes sure a User
 * exists for it:
 * - provider account already linked: sign in as that user
 * - email of an existing account: link only when the provider says it verified
 *   the address (never "dangerous" unconditional linking)
 * - otherwise create a user, with no password and terms not yet accepted, so the
 *   consent screen (/complete-signup) comes next
 */
export async function resolveSocialSignIn(
  input: SocialSignInInput,
): Promise<{ ok: true; userId: string } | { ok: false; error: SocialSignInError }> {
  const linked = await prisma.account.findUnique({
    where: { provider_providerAccountId: { provider: input.provider, providerAccountId: input.providerAccountId } },
    select: { userId: true },
  });
  if (linked) return { ok: true, userId: linked.userId };

  const email = input.email?.trim().toLowerCase();
  if (!email) return { ok: false, error: "no_email" };
  const verified = input.emailVerified === true || input.emailVerified === "true";

  const account = { type: input.type, provider: input.provider, providerAccountId: input.providerAccountId };
  const existing = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { id: true, emailVerifiedAt: true },
  });

  if (existing) {
    if (!verified) return { ok: false, error: "email_exists" };
    await prisma.$transaction([
      prisma.account.create({ data: { ...account, userId: existing.id } }),
      // An address that was never confirmed may have been registered by someone
      // else, who would keep its password: drop it (the owner can set a new one
      // with "forgot password") and mark the address confirmed, since the
      // provider just vouched for it.
      ...(existing.emailVerifiedAt
        ? []
        : [
            prisma.user.update({ where: { id: existing.id }, data: { passwordHash: null, emailVerifiedAt: new Date() } }),
            prisma.emailVerificationToken.deleteMany({ where: { userId: existing.id } }),
          ]),
    ]);
    return { ok: true, userId: existing.id };
  }

  if (!verified) return { ok: false, error: "email_unverified" };

  // Apple sends the name only on the very first sign-in (later its "name" is the
  // email), so it's stored now and never overwritten. The consent screen lets
  // the user fix it.
  const name = input.name && input.name.trim() !== email && !input.name.includes("@") ? input.name.trim().slice(0, 100) : "";
  const user = await prisma.user.create({
    data: { fullName: name, email, passwordHash: null, emailVerifiedAt: new Date(), accounts: { create: account } },
    select: { id: true },
  });
  return { ok: true, userId: user.id };
}

/** The user behind a linked provider account, for the session token. */
export async function findSocialUser(provider: string, providerAccountId: string) {
  const account = await prisma.account.findUnique({
    where: { provider_providerAccountId: { provider, providerAccountId } },
    select: { user: { select: { id: true, fullName: true, email: true, role: true, termsAcceptedAt: true, phone: true } } },
  });
  return account?.user ?? null;
}

/**
 * A Google / Apple account still has to go through /complete-signup: it hasn't
 * accepted the terms, or has no phone number (the email sign-up asks for one, and
 * Google / Apple don't provide it).
 */
export function needsSignupCompletion(user: { termsAcceptedAt: Date | null; phone: string | null }): boolean {
  return !user.termsAcceptedAt || !user.phone;
}

/** Which providers a user signs in with, e.g. for the "forgot password" email. */
export async function linkedProviders(userId: string): Promise<SocialProvider[]> {
  const accounts = await prisma.account.findMany({ where: { userId }, select: { provider: true } });
  return accounts.map((a) => a.provider).filter((p): p is SocialProvider => p === "google" || p === "apple");
}
