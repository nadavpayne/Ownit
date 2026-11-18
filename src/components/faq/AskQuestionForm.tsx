"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { sendFaqQuestion } from "@/actions/faq";
import { trackMetaEvent } from "@/lib/metaPixel";
import { BotCheck } from "@/components/ui/BotCheck";
import { Button } from "@/components/ui/Button";
import { ErrorText, Input, Label, Textarea } from "@/components/ui/Field";

// Bottom of the FAQ page: a personal question that's emailed to the Ownit team.
export function AskQuestionForm({ defaultName, defaultEmail }: { defaultName: string; defaultEmail: string }) {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <section className="mt-12 rounded-2xl border border-slate-200 bg-slate-50 p-6 md:p-8">
      <h2 className="text-xl font-extrabold text-slate-900">לא מצאתם תשובה?</h2>
      <p className="mt-1 text-slate-600">כתבו לנו את השאלה שלכם ונחזור אליכם במייל.</p>

      {sent ? (
        <div role="status" className="mt-6 rounded-xl bg-emerald-50 px-4 py-4 text-emerald-800">
          <p className="font-bold">השאלה נשלחה!</p>
          <p className="mt-1 text-sm">נחזור אליך במייל בהקדם.</p>
        </div>
      ) : (
        <form
          // onSubmit rather than `action`: React resets a form after an action runs,
          // which would wipe the question whenever validation fails.
          onSubmit={(e) => {
            e.preventDefault();
            const formData = new FormData(e.currentTarget);
            setError(null);
            startTransition(async () => {
              const result = await sendFaqQuestion(formData);
              if (result.success) {
                trackMetaEvent("Contact");
                setSent(true);
              }
              else setError(result.error);
            });
          }}
          className="mt-6 flex flex-col gap-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="faq-fullName" required>שם</Label>
              <Input id="faq-fullName" name="fullName" required minLength={2} maxLength={100} autoComplete="name" defaultValue={defaultName} />
            </div>
            <div>
              <Label htmlFor="faq-email" required>אימייל לתשובה</Label>
              <Input
                id="faq-email"
                name="email"
                type="email"
                required
                maxLength={200}
                autoComplete="email"
                dir="ltr"
                className="text-right"
                defaultValue={defaultEmail}
              />
            </div>
          </div>
          <div>
            <Label htmlFor="faq-question" required>השאלה שלך</Label>
            <Textarea
              id="faq-question"
              name="question"
              rows={4}
              required
              minLength={5}
              maxLength={2000}
              placeholder="למשל: כמה זמן לוקח בדרך כלל למכור עסק דרך Ownit?"
            />
          </div>

          {/* Honeypot — hidden from people and screen readers; bots fill it in */}
          <div aria-hidden="true" className="absolute h-px w-px overflow-hidden opacity-0 [clip:rect(0,0,0,0)]">
            <label>
              Website
              <input type="text" name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>

          <BotCheck />

          <ErrorText>{error}</ErrorText>

          <p className="text-xs text-slate-500">
            נשתמש בפרטים רק כדי לענות לשאלה. פרטים נוספים ב
            <Link href="/privacy" className="font-semibold text-brand-700 underline underline-offset-2">מדיניות הפרטיות</Link>.
          </p>

          <Button type="submit" loading={isPending} className="self-start">
            {isPending ? "שולח..." : "שליחת שאלה"}
          </Button>
        </form>
      )}
    </section>
  );
}
