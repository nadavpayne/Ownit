"use client";

import { useEffect, useState } from "react";

export type ToastTone = "ok" | "warn" | "error";

/** Small confirmation that fades out on its own. Render `node` anywhere in the component. */
export function useToast() {
  const [toast, setToast] = useState<{ text: string; tone: ToastTone } | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);
  const node = toast ? (
    <div
      role="status"
      className={`fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full px-5 py-3 text-sm font-medium text-white shadow-lg ${
        toast.tone === "ok" ? "bg-slate-900" : toast.tone === "warn" ? "bg-amber-600" : "bg-red-600"
      }`}
    >
      {toast.text}
    </div>
  ) : null;
  return { show: setToast, node };
}
