"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { cancelSocialSignup, completeSocialSignup } from "@/actions/socialSignup";
import { Button } from "@/components/ui/Button";
import { ErrorText, Input, Label } from "@/components/ui/Field";
import { SKIP_SESSION_PING_ATTR } from "@/components/providers/SessionActivity";
import { appendTrafficSource } from "@/lib/trafficSource";
import { trackMetaEventBeforeLeaving } from "@/lib/metaPixel";

const ROLE_OPTIONS = [
  { value: "BUYER", title: "אני מחפש/ת לקנות עסק" },
  { value: "SELLER", title: "אני רוצה למכור עסק" },
] as const;

const LINK_CLASS = "font-semibold text-brand-700 underline underline-offset-2";

export function CompleteSignupForm({
  isNew,
  needsTerms,
  needsPhone,
  defaultName,
  returnTo,
}: {
  isNew: boolean;
  /** Not accepted the terms yet (otherwise only the phone is missing) */
  needsTerms: boolean;
  needsPhone: boolean;
  defaultName: string;
  returnTo: string;
}) {
  const { update } = useSession();
  const [role, setRole] = useState<"BUYER" | "SELLER">("BUYER");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        formData.set("role", role);
        appendTrafficSource(formData);
        setError(null);
        startTransition(async () => {
          const result = await completeSocialSignup(formData);
          if (!result.success) {
            setError(result.error);
            return;
          }
          // Refreshes the session token, so the proxy stops sending us back here.
          // update() needs an argument: without one it only re-reads the session.
          await update({ consentAccepted: true });
          // A new Google / Apple account finishing sign-up; not an older account that only adds its phone
          if (isNew && needsTerms) await trackMetaEventBeforeLeaving("CompleteRegistration");
          // A full page load, not router.replace: while this screen was open the
          // router prefetched the Navbar links, and the proxy answered each with a
          // redirect back here. Reusing those landed on a blank /complete-signup.
          window.location.replace(returnTo);
        });
      }}
      className="flex flex-col gap-5"
    >
      {isNew && needsTerms && (
        <>
          <div>
            <Label htmlFor="fullName" required>שם מלא</Label>
            <Input id="fullName" name="fullName" required minLength={2} maxLength={100} autoComplete="name" defaultValue={defaultName} />
          </div>

          <div role="group" aria-labelledby="role-label">
            <p id="role-label" className="mb-1.5 text-sm font-medium text-slate-700">אני נרשם/ת בתור</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {ROLE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setRole(option.value)}
                  aria-pressed={role === option.value}
                  className={`rounded-xl border-2 p-4 text-right text-sm font-semibold text-slate-900 transition-colors ${
                    role === option.value ? "border-brand-600 bg-brand-50" : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  {option.title}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Google / Apple don't give a phone number, and the email sign-up asks for one */}
      {needsPhone && (
        <div>
          <Label htmlFor="phone" required>טלפון נייד</Label>
          <Input
            id="phone"
            name="phone"
            type="tel"
            inputMode="tel"
            required
            maxLength={20}
            autoComplete="tel"
            dir="ltr"
            className="text-right"
            placeholder="050-1234567"
            aria-describedby="phone-help"
          />
          <p id="phone-help" className="mt-1 text-xs text-slate-500">
            לא מוצג באתר. משמש ליצירת קשר לגבי פניות ועסקים שפרסמתם.
          </p>
        </div>
      )}

      {needsTerms && (
        <>
          <label className="flex cursor-pointer items-start gap-2 text-sm text-slate-700">
            <input type="checkbox" name="acceptTerms" required className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600" />
            <span>
              מלאו לי 18, וקראתי ואני מסכים/ה ל
              <Link href="/terms" target="_blank" className={LINK_CLASS}>תקנון</Link>
              {" "}ול
              <Link href="/privacy" target="_blank" className={LINK_CLASS}>מדיניות הפרטיות</Link>
              <span className="text-red-500"> *</span>
            </span>
          </label>

          {/* Separate from the terms and unchecked by default: never implied by signing in */}
          <label className="flex cursor-pointer items-start gap-2 text-sm text-slate-700">
            <input type="checkbox" name="marketingOptIn" className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600" />
            אשמח לקבל במייל עדכונים על עסקים חדשים למכירה (אפשר להסיר בכל עת)
          </label>
        </>
      )}

      <ErrorText>{error}</ErrorText>

      <div className="flex flex-col gap-3">
        <Button type="submit" loading={isPending}>
          {isPending ? "שומר..." : "המשך"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={isPending}
          {...{ [SKIP_SESSION_PING_ATTR]: true }}
          onClick={() =>
            startTransition(async () => {
              await cancelSocialSignup();
              await signOut({ redirect: false });
              // Full page load for the same reason as after "המשך" above
              window.location.replace("/");
            })
          }
        >
          {/* Only an account that never accepted the terms is deleted by this */}
          {isNew && needsTerms ? "ביטול ההרשמה" : "התנתקות"}
        </Button>
      </div>
    </form>
  );
}
