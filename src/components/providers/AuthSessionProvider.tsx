"use client";

import { SessionProvider } from "next-auth/react";
import type { ReactNode } from "react";
import { SessionActivity } from "@/components/providers/SessionActivity";

export function AuthSessionProvider({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <SessionActivity />
      {children}
    </SessionProvider>
  );
}
