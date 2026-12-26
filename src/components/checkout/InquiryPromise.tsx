import { INQUIRY_PROMISE } from "@/lib/pricing";

/** The minimum-inquiries promise, shown above the plan cards. The exact terms are in the תקנון. */
export function InquiryPromise({ className = "" }: { className?: string }) {
  return (
    <p className={`rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-base font-bold text-emerald-900 ${className}`}>{INQUIRY_PROMISE}</p>
  );
}
