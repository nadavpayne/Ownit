import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: "BUYER" | "SELLER" | "ADMIN";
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
  }
}
