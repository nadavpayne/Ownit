"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { isStaleTabError, reloadIfStaleTab } from "@/lib/staleTab";

// Shown when a page throws. Never prints the error itself: in production Next.js
// already replaces server error messages with a digest, and the digest is all
// that's needed to find the full error in the Cloudflare Worker logs.
export default function Error({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
    reloadIfStaleTab(error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
      <h1 className="text-2xl font-extrabold text-slate-900">משהו השתבש</h1>
      <p className="mt-3 text-slate-600">אירעה תקלה בטעינת העמוד. אפשר לנסות שוב, ואם זה חוזר — לכתוב לנו.</p>
      {error.digest && <p className="mt-2 text-xs text-slate-500" dir="ltr">קוד תקלה: {error.digest}</p>}
      <div className="mt-8 flex gap-3">
        <Button onClick={() => (isStaleTabError(error) ? window.location.reload() : retry())}>לנסות שוב</Button>
        <Link href="/" className="inline-flex items-center rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
          לדף הבית
        </Link>
      </div>
    </div>
  );
}
