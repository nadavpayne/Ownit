"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getSession, signOut, useSession } from "next-auth/react";

// Inactivity timeout. The session cookie expires SESSION_IDLE_SECONDS (lib/auth)
// after the last session check, so while the user is clicking or typing this pings
// one every few minutes to keep it alive. Once it really expires, the page
// switches to signed-out instead of still showing "שלום, ..." until a reload.
const PING_EVERY_MS = 5 * 60 * 1000;

export function SessionActivity() {
  const router = useRouter();
  const { data, status } = useSession();
  const lastPing = useRef(0);
  // Expiry from this tab's own pings; `data.expires` also moves when another tab renews the shared cookie
  const [pingedExpiresAt, setPingedExpiresAt] = useState(0);
  const expiresAt = Math.max(pingedExpiresAt, data?.expires ? new Date(data.expires).getTime() : 0);

  useEffect(() => {
    if (status !== "authenticated") return;
    const onActivity = () => {
      if (Date.now() - lastPing.current < PING_EVERY_MS) return;
      lastPing.current = Date.now();
      getSession().then((s) => s?.expires && setPingedExpiresAt(new Date(s.expires).getTime()));
    };
    const events = ["pointerdown", "keydown"] as const;
    events.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));
    return () => events.forEach((e) => window.removeEventListener(e, onActivity));
  }, [status]);

  useEffect(() => {
    if (status !== "authenticated" || !expiresAt) return;
    // A few seconds past the expiry, so this check can't itself extend a live session
    const timer = setTimeout(async () => {
      const s = await getSession();
      if (s?.expires) {
        setPingedExpiresAt(new Date(s.expires).getTime()); // renewed from another tab
        return;
      }
      await signOut({ redirect: false });
      router.refresh();
    }, Math.max(expiresAt - Date.now() + 5000, 0));
    return () => clearTimeout(timer);
  }, [status, expiresAt, router]);

  return null;
}
