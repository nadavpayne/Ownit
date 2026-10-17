import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import Apple from "next-auth/providers/apple";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { clientIp, hashIp, isRateLimited, MINUTE } from "@/lib/rateLimit";
import { isEmailVerificationRequired } from "@/lib/emailVerification";
import { findSocialUser, needsSignupCompletion, resolveSocialSignIn, SOCIAL_PROVIDERS } from "@/lib/socialAuth";

const credentialsSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

/**
 * Signed-in sessions end after this long without activity. Every session check
 * (SessionActivity pings one on clicks and key presses) pushes the expiry forward.
 */
export const SESSION_IDLE_SECONDS = 2 * 60 * 60;

/** With "השאר אותי מחובר" ticked at login, the session lasts this long on that device instead. */
export const REMEMBER_ME_SECONDS = 30 * 24 * 60 * 60;

// Brute-force protection: attempts per 15 minutes, counted per email+IP and per IP
const LOGIN_WINDOW_MS = 15 * MINUTE;
const LOGIN_ATTEMPTS_PER_ACCOUNT = 8;
const LOGIN_ATTEMPTS_PER_IP = 30;

// The code reaches the login form (signIn(...).code), which shows a matching message
class TooManyAttempts extends CredentialsSignin {
  code = "rate_limited";
}
class EmailNotVerified extends CredentialsSignin {
  code = "email_not_verified";
}

// Apple returns to /api/auth/callback/apple with a cross-site POST (response_mode
// form_post), and browsers don't send SameSite=Lax cookies on those, so its
// state / nonce checks would always fail. These one-time cookies (and the return
// address) are sent cross-site in production instead, which needs HTTPS.
const crossSiteOAuthCookie = { options: { sameSite: "none" as const, secure: true } };
const oauthCookies =
  process.env.NODE_ENV === "production"
    ? { state: crossSiteOAuthCookie, nonce: crossSiteOAuthCookie, callbackUrl: crossSiteOAuthCookie, pkceCodeVerifier: crossSiteOAuthCookie }
    : undefined;

export const { handlers, auth, signIn, signOut } = NextAuth({
  // The cookie can live as long as the longest session; the 2-hour idle limit for
  // sessions without "remember me" is enforced in the jwt callback below.
  session: { strategy: "jwt", maxAge: REMEMBER_ME_SECONDS },
  // Errors (cancelled sign-in, an account that can't be linked) land on /login?error=
  pages: { signIn: "/login", error: "/login" },
  cookies: oauthCookies,
  providers: [
    // Only basic profile + email: Google's default "openid email profile", Apple's "name email"
    ...(SOCIAL_PROVIDERS.google ? [Google({ authorization: { params: { prompt: "select_account" } } })] : []),
    ...(SOCIAL_PROVIDERS.apple ? [Apple] : []),
    Credentials({
      credentials: {
        email: { label: "אימייל", type: "email" },
        password: { label: "סיסמה", type: "password" },
        remember: { label: "השאר אותי מחובר", type: "checkbox" },
      },
      authorize: async (rawCredentials, request) => {
        const parsed = credentialsSchema.safeParse(rawCredentials);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;

        const ipHash = hashIp(clientIp(request.headers));
        const [accountLimited, ipLimited] = await Promise.all([
          isRateLimited(`login:${ipHash}:${email.toLowerCase()}`, LOGIN_ATTEMPTS_PER_ACCOUNT, LOGIN_WINDOW_MS),
          isRateLimited(`login:${ipHash}`, LOGIN_ATTEMPTS_PER_IP, LOGIN_WINDOW_MS),
        ]);
        if (accountLimited || ipLimited) throw new TooManyAttempts();

        const user = await prisma.user.findUnique({ where: { email } });
        // Accounts created with Google / Apple have no password until they set one
        if (!user?.passwordHash) return null;

        const passwordMatches = await bcrypt.compare(password, user.passwordHash);
        if (!passwordMatches) return null;

        // Checked after the password, so this never reveals whether an address is registered
        if (!user.emailVerifiedAt && isEmailVerificationRequired()) throw new EmailNotVerified();

        return {
          id: user.id,
          name: user.fullName,
          email: user.email,
          role: user.role,
          remember: rawCredentials.remember === "true",
        };
      },
    }),
  ],
  callbacks: {
    // Google / Apple: link or create the user, or send them back to /login with a reason
    signIn: async ({ user, account, profile }) => {
      if (!account || account.type === "credentials") return true;
      const result = await resolveSocialSignIn({
        provider: account.provider,
        providerAccountId: account.providerAccountId,
        type: account.type,
        email: profile?.email ?? user.email,
        emailVerified: profile?.email_verified,
        name: user.name,
      });
      return result.ok ? true : `/login?error=${result.error}`;
    },
    jwt: async ({ token, user, account, trigger }) => {
      const now = Date.now();
      if (account && account.type !== "credentials") {
        // The token gets our user id, not the provider's (signIn above made sure one exists)
        const dbUser = await findSocialUser(account.provider, account.providerAccountId);
        if (!dbUser) return null;
        token.id = dbUser.id;
        token.role = dbUser.role;
        token.name = dbUser.fullName || null;
        token.email = dbUser.email;
        token.picture = null;
        token.needsConsent = needsSignupCompletion(dbUser);
        token.remember = false;
        token.lastSeen = now;
        return token;
      }
      if (user) {
        token.id = user.id as string;
        token.role = user.role;
        token.remember = user.remember === true;
        token.needsConsent = false;
        token.lastSeen = now;
        return token;
      }
      // update() after the consent screen: re-read what it saved
      if (trigger === "update" && token.needsConsent && typeof token.id === "string") {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.id },
          select: { fullName: true, role: true, termsAcceptedAt: true, phone: true },
        });
        if (!dbUser) return null;
        token.needsConsent = needsSignupCompletion(dbUser);
        token.role = dbUser.role;
        token.name = dbUser.fullName || null;
      }
      // Without "remember me" the session ends after SESSION_IDLE_SECONDS idle.
      // (Tokens from before this field existed count from now.)
      const lastSeen = typeof token.lastSeen === "number" ? token.lastSeen : now;
      if (!token.remember && now - lastSeen > SESSION_IDLE_SECONDS * 1000) return null;
      token.lastSeen = now;
      return token;
    },
    session: async ({ session, token }) => {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as "BUYER" | "SELLER" | "ADMIN";
        session.user.needsConsent = token.needsConsent === true;
      }
      // The browser-side idle timer (SessionActivity) signs out at this time
      if (!token.remember) {
        const lastSeen = typeof token.lastSeen === "number" ? token.lastSeen : Date.now();
        session.expires = new Date(lastSeen + SESSION_IDLE_SECONDS * 1000).toISOString() as typeof session.expires;
      }
      return session;
    },
  },
});
