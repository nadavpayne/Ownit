import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { clientIp, hashIp, isRateLimited, MINUTE } from "@/lib/rateLimit";
import { isEmailVerificationRequired } from "@/lib/emailVerification";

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

export const { handlers, auth, signIn, signOut } = NextAuth({
  // The cookie can live as long as the longest session; the 2-hour idle limit for
  // sessions without "remember me" is enforced in the jwt callback below.
  session: { strategy: "jwt", maxAge: REMEMBER_ME_SECONDS },
  pages: { signIn: "/login" },
  providers: [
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
        if (!user) return null;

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
    jwt: async ({ token, user }) => {
      const now = Date.now();
      if (user) {
        token.id = user.id as string;
        token.role = user.role as string;
        token.remember = user.remember === true;
        token.lastSeen = now;
        return token;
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
