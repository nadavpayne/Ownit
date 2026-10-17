"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getSession, signOut, useSession } from "next-auth/react";

// Inactivity timeout. The session cookie expires SESSION_IDLE_SECONDS (lib/auth)
// after the last session check, so while the user is clicking or typing this pings
// one every few minutes to keep it alive. Once it really expires, the page
// switches to signed-out instead of still showing "שלום, ..." until a reload.
const PING_EVERY_MS = 5 * 60 * 1000;
// Browsers run a longer setTimeout immediately. A "remember me" session lasts 30 days,
// so uncapped the check below fired at once, renewed the session, re-armed itself and
// looped, re-saving the cookie so fast that signing out was undone straight away.
const MAX_TIMEOUT_MS = 2 ** 31 - 1;

/** Taps on these (the sign-out buttons) don't renew the session they're about to end. */
export const SKIP_SESSION_PING_ATTR = "data-skip-session-ping";

export function SessionActivity() {
  const router = useRouter();
  const { data, status } = useSession();
  const lastPing = useRef(0);
  // Expiry from this tab's own pings; `data.expires` also moves when another tab renews the shared cookie
  const [pingedExpiresAt, setPingedExpiresAt] = useState(0);
  const expiresAt = Math.max(pingedExpiresAt, data?.expires ? new Date(data.expires).getTime() : 0);

  useEffect(() => {
    if (status !== "authenticated") return;
    const onActivity = (e: Event) => {
      if (Date.now() - lastPing.current < PING_EVERY_MS) return;
      // A renewal racing the sign-out request could land after it and restore the cookie
      if (e.target instanceof Element && e.target.closest(`[${SKIP_SESSION_PING_ATTR}]`)) return;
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
    }, Math.min(Math.max(expiresAt - Date.now() + 5000, 0), MAX_TIMEOUT_MS));
    return () => clearTimeout(timer);
  }, [status, expiresAt, router]);

  return null;
}
