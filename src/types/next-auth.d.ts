import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: "BUYER" | "SELLER" | "ADMIN";
      /** Signed in with Google / Apple and hasn't accepted the terms or added a phone yet (see /complete-signup) */
      needsConsent: boolean;
    } & DefaultSession["user"];
  }

  interface User {
    role?: "BUYER" | "SELLER" | "ADMIN";
    remember?: boolean;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: "BUYER" | "SELLER" | "ADMIN";
    /** Ticked "השאר אותי מחובר" at login: no idle limit, 30-day session */
    remember?: boolean;
    /** Last session check (ms), for the idle limit */
    lastSeen?: number;
    /** Google / Apple sign-in without accepted terms or a phone yet; the proxy sends it to /complete-signup */
    needsConsent?: boolean;
  }
}
