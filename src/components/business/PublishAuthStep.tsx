"use client";

import { useState } from "react";
import { LoginForm } from "@/components/auth/LoginForm";
import { RegisterForm } from "@/components/auth/RegisterForm";

/**
 * Last screen of the add-business wizard for a visitor who isn't signed in: sign
 * up or sign in right here, without leaving the page, so everything already
 * filled in (photos and documents included) is still there to publish.
 */
export function PublishAuthStep({
  defaults,
  onAuthenticated,
}: {
  defaults: { fullName: string; email: string; phone: string };
  onAuthenticated: () => void;
}) {
  const [mode, setMode] = useState<"register" | "login">("register");

  const tab = (value: typeof mode, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === value}
      onClick={() => setMode(value)}
      className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
        mode === value ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div>
      <h2 className="text-xl font-extrabold text-slate-900 md:text-2xl">כמעט סיימנו! נשאר רק לפרסם</h2>
      <p className="mt-2 text-slate-600">
        כל הפרטים שמילאתם נשמרו. כדי לפרסם את העסק, צרו חשבון חינמי או התחברו — ומיד אחר כך תבחרו מסלול פרסום.
      </p>

      <div role="tablist" className="mt-6 flex gap-1 rounded-xl bg-slate-100 p-1">
        {tab("register", "הרשמה")}
        {tab("login", "יש לי חשבון")}
      </div>

      <div className="mt-6">
        {mode === "register" ? (
          <RegisterForm
            defaults={defaults}
            defaultRole="SELLER"
            hideRolePicker
            onSuccess={onAuthenticated}
          />
        ) : (
          <LoginForm defaultEmail={defaults.email} onSuccess={onAuthenticated} />
        )}
      </div>
    </div>
  );
}
