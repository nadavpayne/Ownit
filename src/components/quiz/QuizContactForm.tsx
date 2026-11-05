"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { submitQuizLead } from "@/actions/quiz";
import { BotCheck } from "@/components/ui/BotCheck";
import { Button } from "@/components/ui/Button";
import { ErrorText, Input, Label } from "@/components/ui/Field";
import { DRAFT_KEY } from "@/components/business/DreamBusinessForm";
import { isValidIsraeliPhoneAny, LEAD_ERRORS } from "@/lib/validations/lead";
import { appendTrafficSource } from "@/lib/trafficSource";

/**
 * Name, phone and email on the quiz result. The answers ride along as hidden fields and are
 * scored again on the server. Once sent, it offers an email alert for the top match's group
 * through the dream-business flow (which asks a signed-out buyer to open an account first).
 */
export function QuizContactForm({
  answers,
  alert,
}: {
  answers: Record<string, string>;
  alert: { groupId: string; groupName: string; priceRange: string } | null;
}) {
  const router = useRouter();
  const { status } = useSession();
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function startAlert() {
    if (!alert) return;
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ cityId: "", groupId: alert.groupId, type: "", priceRange: alert.priceRange }));
    router.push(status === "authenticated" ? "/dream-business" : `/register?callbackUrl=${encodeURIComponent("/dream-business")}`);
  }

  if (sent) {
    return (
      <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center text-emerald-800">
        <p className="text-lg font-bold">שלחנו לך את התוצאה למייל ✓</p>
        <p className="mt-1 text-sm">צוות Ownit יעבור עליה ויחזור אליך עם עסקים מתאימים.</p>
        {alert && (
          <Button type="button" onClick={startAlert} className="mt-5">
            הפעילו התראה על {alert.groupName}
          </Button>
        )}
      </div>
    );
  }

  return (
    <form
      // onSubmit rather than `action`: React resets a form after an action runs, wiping what was typed
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        for (const [key, value] of Object.entries(answers)) formData.set(key, value);
        appendTrafficSource(formData);
        setError(null);
        if (!isValidIsraeliPhoneAny(String(formData.get("phone") ?? ""))) {
          setPhoneError(LEAD_ERRORS.phone);
          return;
        }
        startTransition(async () => {
          const result = await submitQuizLead(formData);
          if (result.success) setSent(true);
          else setError(result.error);
        });
      }}
      className="flex flex-col gap-4 rounded-2xl border border-brand-200 bg-brand-50/60 p-6"
    >
      <div>
        <p className="text-lg font-bold text-slate-900">קבלו את כל העסקים שמתאימים לכם</p>
        <p className="mt-1 text-sm text-slate-600">נשלח לכם את התוצאה המלאה, וצוות Ownit יחזור אליכם עם עסקים שמתאימים בדיוק לכם.</p>
      </div>

      <div>
        <Label htmlFor="quiz-fullName" required>שם מלא</Label>
        <Input id="quiz-fullName" name="fullName" required minLength={2} maxLength={100} autoComplete="name" />
      </div>
      <div>
        <Label htmlFor="quiz-phone" required>טלפון</Label>
        <Input
          id="quiz-phone"
          name="phone"
          type="tel"
          inputMode="tel"
          required
          maxLength={30}
          autoComplete="tel"
          dir="ltr"
          className="text-right"
          placeholder="05X-XXXXXXX"
          aria-invalid={!!phoneError}
          aria-describedby={phoneError ? "quiz-phone-error" : undefined}
          onChange={() => setPhoneError(null)}
          onBlur={(e) => setPhoneError(e.target.value && !isValidIsraeliPhoneAny(e.target.value) ? LEAD_ERRORS.phone : null)}
        />
        {phoneError && (
          <p id="quiz-phone-error" className="mt-1.5 text-sm text-red-600">
            {phoneError}
          </p>
        )}
      </div>
      <div>
        <Label htmlFor="quiz-email" required>אימייל</Label>
        <Input id="quiz-email" name="email" type="email" required maxLength={200} autoComplete="email" dir="ltr" className="text-right" />
      </div>

      <label className="flex cursor-pointer items-start gap-2 text-sm text-slate-700">
        <input type="checkbox" name="contactConsent" required className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600" />
        <span>
          מלאו לי 18, ואני מסכים/ה שצוות Ownit יחזור אליי בנוגע לעסקים מתאימים, כמפורט ב
          <Link href="/privacy" target="_blank" className="font-semibold text-brand-700 underline underline-offset-2">מדיניות הפרטיות</Link>
          <span className="text-red-500"> *</span>
        </span>
      </label>
      <label className="flex cursor-pointer items-start gap-2 text-sm text-slate-700">
        <input type="checkbox" name="newsletterOptIn" className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600" />
        אשמח לקבל עדכונים על עסקים חדשים למכירה (אפשר להסיר בכל עת)
      </label>

      {/* Honeypot — hidden from people and screen readers; bots fill it in */}
      <div aria-hidden="true" className="absolute h-px w-px overflow-hidden opacity-0 [clip:rect(0,0,0,0)]">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <BotCheck />
      <ErrorText>{error}</ErrorText>

      <Button type="submit" loading={isPending} className="w-full">
        {isPending ? "שולח..." : "שלחו לי את העסקים שמתאימים לי"}
      </Button>
    </form>
  );
}
