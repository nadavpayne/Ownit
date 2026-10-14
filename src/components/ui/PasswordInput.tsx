"use client";

import { useState, type InputHTMLAttributes } from "react";
import { Input } from "@/components/ui/Field";

/**
 * Password field with an eye button that shows/hides what was typed. The text is
 * laid out left-to-right (so "Secret123!" doesn't render as "!Secret123" on this
 * RTL site) but stays right-aligned like the other fields; the button sits on the
 * left, where the typed characters don't reach.
 */
export function PasswordInput(props: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <Input {...props} type={visible ? "text" : "password"} dir="ltr" className={`pl-12 text-right ${props.className ?? ""}`} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "הסתרת הסיסמה" : "הצגת הסיסמה"}
        aria-pressed={visible}
        aria-controls={props.id}
        className="absolute inset-y-0 left-0 flex w-12 items-center justify-center rounded-l-xl text-slate-500 transition-colors hover:text-slate-700 focus-visible:text-brand-600 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600"
      >
        {visible ? <EyeOpenIcon /> : <EyeClosedIcon />}
      </button>
    </div>
  );
}

/** Open eye with lashes: the password is showing. */
function EyeOpenIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
      <path d="M2.5 13c2.2-3.6 5.6-5.5 9.5-5.5s7.3 1.9 9.5 5.5c-2.2 3.6-5.6 5.5-9.5 5.5S4.7 16.6 2.5 13z" />
      <circle cx="12" cy="13" r="2.8" />
      {/* lashes */}
      <path d="M12 7.5V4.8M7.6 8.6 6.3 6.3M16.4 8.6l1.3-2.3M4.3 10.6 2.6 8.9M19.7 10.6l1.7-1.7" />
    </svg>
  );
}

/** Closed eye with lashes: the password is hidden. */
function EyeClosedIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
      <path d="M2.5 10c2.2 3.4 5.6 5.2 9.5 5.2s7.3-1.8 9.5-5.2" />
      {/* lashes */}
      <path d="M12 15.2v2.8M7.4 14.3 6 16.7M16.6 14.3l1.4 2.4M4.2 12.4l-1.8 1.8M19.8 12.4l1.8 1.8" />
    </svg>
  );
}
