"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { createLead } from "@/actions/leads";
import { FacebookGroupInvite } from "@/components/business/FacebookGroupInvite";
import { BotCheck } from "@/components/ui/BotCheck";
import { Button } from "@/components/ui/Button";
import { ErrorText, Input, Label, Textarea } from "@/components/ui/Field";
import { formatPrice } from "@/lib/format";
import { isValidIsraeliPhoneAny, LEAD_ERRORS } from "@/lib/validations/lead";
import { appendTrafficSource } from "@/lib/trafficSource";
import { trackMetaEvent } from "@/lib/metaPixel";

/** Plain values only: props of a client component can't carry Prisma Decimals. */
export type SimilarListing = {
  id: string;
  href: string;
  title: string;
  price: string | null;
  mainImageUrl: string | null;
  city: { name: string };
};

// Buyer inquiry form on the listing page. The inquiry goes to the Ownit team,
// never straight to the seller — the note under the button says so.
export function InquiryForm({
  listingId,
  defaultName,
  defaultEmail,
  similar,
}: {
  listingId: string;
  defaultName: string;
  defaultEmail: string;
  similar: SimilarListing[];
}) {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (sent) {
    return (
      <div>
        <div role="status" className="rounded-xl bg-emerald-50 px-4 py-4 text-emerald-800">
          <p className="font-bold">הפנייה התקבלה!</p>
          <p className="mt-1 text-sm">צוות Ownit יחזור אליך תוך 24 שעות.</p>
        </div>
        {similar.length > 0 && (
          <div className="mt-6">
            <p className="mb-3 text-sm font-semibold text-slate-800">עסקים דומים שאולי יעניינו אותך</p>
            <ul className="flex flex-col gap-3">
              {similar.map((b) => (
                <li key={b.id}>
                  <Link
                    href={b.href}
                    className="flex items-center gap-3 rounded-xl border border-slate-200 p-2 transition-colors hover:border-brand-500 hover:bg-brand-50"
                  >
                    <span className="relative h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                      {b.mainImageUrl && (
                        <Image src={b.mainImageUrl} alt="" fill className="object-cover" sizes="64px" />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="line-clamp-1 block text-sm font-semibold text-slate-900">{b.title}</span>
                      <span className="block text-xs text-slate-500">
                        {b.city.name} · {formatPrice(b.price)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        <FacebookGroupInvite source="inquiry" className="mt-6" />
      </div>
    );
  }

  return (
    <form
      // onSubmit rather than `action`: React resets a form after an action runs,
      // which would wipe everything the buyer typed whenever validation fails.
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        appendTrafficSource(formData);
        setError(null);
        if (!isValidIsraeliPhoneAny(String(formData.get("phone") ?? ""))) {
          setPhoneError(LEAD_ERRORS.phone);
          return;
        }
        startTransition(async () => {
          const result = await createLead(listingId, formData);
          if (result.success) {
            trackMetaEvent("Lead", { content_ids: [listingId], content_type: "product" });
            setSent(true);
          } else setError(result.error);
        });
      }}
      className="flex flex-col gap-4"
    >
      <p className="text-base font-bold text-slate-900">מעוניינים בעסק? השאירו פרטים</p>

      <div>
        <Label htmlFor="lead-fullName" required>שם מלא</Label>
        <Input id="lead-fullName" name="fullName" required minLength={2} maxLength={100} autoComplete="name" defaultValue={defaultName} />
      </div>
      <div>
        <Label htmlFor="lead-phone" required>טלפון</Label>
        <Input
          id="lead-phone"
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
          aria-describedby={phoneError ? "lead-phone-error" : undefined}
          onChange={() => setPhoneError(null)}
          onBlur={(e) =>
            setPhoneError(e.target.value && !isValidIsraeliPhoneAny(e.target.value) ? LEAD_ERRORS.phone : null)
          }
        />
        {phoneError && (
          <p id="lead-phone-error" className="mt-1.5 text-sm text-red-600">
            {phoneError}
          </p>
        )}
      </div>
      <div>
        <Label htmlFor="lead-email" required>אימייל</Label>
        <Input
          id="lead-email"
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

      <div>
        <Label htmlFor="lead-message">הודעה (לא חובה)</Label>
        <Textarea
          id="lead-message"
          name="message"
          rows={3}
          maxLength={2000}
          placeholder="מה מעניין אותך בעסק? יש לך ניסיון בתחום?"
        />
      </div>

      <label className="flex cursor-pointer items-start gap-2 text-sm text-slate-700">
        <input type="checkbox" name="shareConsent" required className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600" />
        <span>
          מלאו לי 18, ואני מסכים/ה שפרטיי יועברו לבעל העסק, כמפורט ב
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

      <div>
        <Button type="submit" loading={isPending} className="w-full">
          {isPending ? "שולח..." : "שליחת פנייה"}
        </Button>
        <p className="mt-2 text-center text-xs leading-relaxed text-slate-500">
          הפנייה נבדקת על ידי צוות Ownit ותועבר למוכר במידה ורלוונטית
        </p>
      </div>
    </form>
  );
}
