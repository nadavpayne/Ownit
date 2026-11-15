// Accepted cards and the "secure payment" mark, beside the pay button and in the footer.
// Simple drawn marks (no image files), sized by the parent's font size.

/** One card mark in a white rounded box. */
function CardMark({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <li className="flex h-7 w-11 items-center justify-center rounded-md border border-slate-200 bg-white" title={label}>
      <span className="sr-only">{label}</span>
      <svg aria-hidden="true" viewBox="0 0 44 28" className="h-full w-full">
        {children}
      </svg>
    </li>
  );
}

/** Visa, Mastercard, American Express, Diners and Isracard, then a lock with "תשלום מאובטח". */
export function PaymentBadges({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      <ul aria-label="כרטיסי אשראי מקובלים" className="flex flex-wrap items-center gap-1.5" dir="ltr">
        <CardMark label="Visa">
          <text x="22" y="19" textAnchor="middle" fontSize="12" fontWeight="900" fontStyle="italic" fill="#1a1f71" fontFamily="Arial, sans-serif">VISA</text>
        </CardMark>
        <CardMark label="Mastercard">
          <circle cx="18" cy="14" r="7.5" fill="#eb001b" />
          <circle cx="26" cy="14" r="7.5" fill="#f79e1b" fillOpacity="0.9" />
        </CardMark>
        <CardMark label="American Express">
          <rect x="5" y="6" width="34" height="16" rx="2" fill="#2e77bc" />
          <text x="22" y="18" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#fff" fontFamily="Arial, sans-serif">AMEX</text>
        </CardMark>
        <CardMark label="Diners Club">
          <circle cx="22" cy="14" r="8" fill="none" stroke="#0079be" strokeWidth="2.5" />
          <line x1="22" y1="7" x2="22" y2="21" stroke="#0079be" strokeWidth="2" />
        </CardMark>
        <CardMark label="ישראכרט">
          <text x="22" y="18" textAnchor="middle" fontSize="8" fontWeight="900" fill="#003876" fontFamily="Arial, sans-serif">ISRACARD</text>
        </CardMark>
      </ul>
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
        תשלום מאובטח
      </span>
    </div>
  );
}
