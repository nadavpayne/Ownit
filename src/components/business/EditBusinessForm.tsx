"use client";

import { useCallback, useRef, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { updateBusiness } from "@/actions/myBusinesses";
import { Button } from "@/components/ui/Button";
import { ErrorText, Input, Label, Select, Textarea, fieldBaseClass } from "@/components/ui/Field";
import { CategoryPicker } from "@/components/ui/CategoryPicker";
import { LocationPicker } from "@/components/ui/LocationPicker";
import { formatNumber } from "@/lib/format";
import { digitsWithCommasKeepingCaret } from "@/lib/numberInput";
import { uploadListingPhoto } from "@/lib/imageUpload";
import {
  MAX_AMOUNT_DIGITS,
  REVENUE_RANGE_OPTIONS,
  TREND_OPTIONS,
  VISIBILITY_OPTIONS,
  type RevenueRangeValue,
  type TrendValue,
  type VisibilityValue,
} from "@/lib/financials";
import { PARTNER_TYPE_LABELS } from "@/lib/validations/business";

type CategoryGroup = { id: string; name: string; categories: { id: string; name: string }[] };

export type EditValues = {
  title: string;
  categoryId: string;
  cityId: string;
  address: string;
  price: string;
  reasonForSale: string;
  description: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  partnerType: "INVESTOR" | "ACTIVE" | "SILENT" | "";
  businessAgeYears: string;
  employeeCount: string;
  revenueRange: RevenueRangeValue | "";
  annualRevenue: string;
  ownerMonthlyProfit: string;
  monthlyRent: string;
  otherMonthlyCosts: string;
  trend: TrendValue | "";
  financialsVisibility: VisibilityValue;
};

/** A photo in the form: one the listing already has, or a new file to upload. The first is the main photo. */
type Photo = { key: string; url: string; file?: undefined } | { key: string; file: File; url?: undefined };

const MAX_PHOTOS = 30;

/**
 * Editing a listing from "העסקים שלי": the same details as the add-business
 * wizard, on one page. The listing type itself can't change.
 */
export function EditBusinessForm({
  businessId,
  type,
  categoryGroups,
  cities,
  directUpload,
  photos: initialPhotos,
  initial,
}: {
  businessId: string;
  type: "SALE" | "PARTNERSHIP" | "FRANCHISE" | "RENT";
  categoryGroups: CategoryGroup[];
  cities: { id: string; name: string }[];
  /** Upload new photos from the browser straight to Blob storage (production) */
  directUpload: boolean;
  photos: string[];
  initial: EditValues;
}) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [photos, setPhotos] = useState<Photo[]>(() => initialPhotos.map((url) => ({ key: url, url })));
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [isUploading, setIsUploading] = useState(false);
  const errorRef = useRef<HTMLDivElement>(null);
  const isRent = type === "RENT";

  const set = <K extends keyof EditValues>(key: K, value: EditValues[K]) => setValues((v) => ({ ...v, [key]: value }));

  function showError(message: string) {
    setError(message);
    requestAnimationFrame(() => errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }));
  }

  function submit() {
    setError(null);
    if (!values.categoryId) return showError("יש לבחור קטגוריה");
    if (!values.cityId) return showError("יש לבחור עיר");
    if (!(Number(values.price) > 0)) return showError("יש להזין מחיר תקין");
    if (!isRent && !values.revenueRange) return showError("יש לבחור טווח מחזור שנתי");
    if (type === "PARTNERSHIP" && !values.partnerType) return showError("יש לבחור סוג שותף מבוקש");

    const formData = new FormData();
    for (const [key, value] of Object.entries(values)) formData.set(key, value);

    startTransition(async () => {
      let entries: ({ url: string } | { file: number })[];
      if (directUpload) {
        // Production: new photos go straight to storage first; the server gets their addresses
        setIsUploading(true);
        try {
          const urls = await Promise.all(photos.map((p) => (p.file ? uploadListingPhoto(p.file) : Promise.resolve(p.url))));
          entries = urls.map((url) => ({ url }));
        } catch {
          showError("העלאת התמונות נכשלה. בדקו את החיבור ונסו שוב.");
          return;
        } finally {
          setIsUploading(false);
        }
      } else {
        let fileIndex = 0;
        entries = photos.map((p) => {
          if (!p.file) return { url: p.url };
          formData.append("newPhotos", p.file);
          return { file: fileIndex++ };
        });
      }
      formData.set("photos", JSON.stringify(entries));

      const result = await updateBusiness(businessId, formData);
      if (!result.success) {
        showError(result.error);
        return;
      }
      router.push(`/my-businesses?updated=${businessId}`);
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="flex flex-col gap-8"
    >
      <div ref={errorRef} className="scroll-mt-24">
        {error && (
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </p>
        )}
      </div>

      <Section title="פרטי העסק">
        <div>
          <Label htmlFor="title" required>כותרת</Label>
          <Input id="title" required minLength={3} maxLength={120} value={values.title} onChange={(e) => set("title", e.target.value)} />
        </div>
        <div>
          <Label required>קטגוריה</Label>
          <CategoryPicker
            groups={categoryGroups}
            value={values.categoryId}
            onChange={(categoryId) => set("categoryId", categoryId)}
            placeholder="בחרו תחום ואז קטגוריה"
            fieldName="קטגוריה"
            fieldClassName={fieldBaseClass}
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="cityId" required>עיר</Label>
            <LocationPicker
              id="cityId"
              cities={cities}
              value={{ region: "", cityId: values.cityId }}
              onChange={(next) => set("cityId", next.cityId)}
              placeholder="בחרו אזור ואז עיר"
              fieldName="עיר"
              fieldClassName={fieldBaseClass}
            />
          </div>
          <div>
            <Label htmlFor="address">כתובת מדויקת (לא חובה)</Label>
            <Input id="address" maxLength={200} value={values.address} onChange={(e) => set("address", e.target.value)} placeholder="רחוב ומספר" />
          </div>
        </div>
        {!isRent && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <CountField id="businessAgeYears" label="ותק העסק (שנים)" value={values.businessAgeYears} onChange={(v) => set("businessAgeYears", v)} />
            <CountField id="employeeCount" label="מספר עובדים" value={values.employeeCount} onChange={(v) => set("employeeCount", v)} />
          </div>
        )}
        {type === "PARTNERSHIP" && (
          <div>
            <Label htmlFor="partnerType" required>סוג השותף המבוקש</Label>
            <Select id="partnerType" value={values.partnerType} onChange={(e) => set("partnerType", e.target.value as EditValues["partnerType"])}>
              <option value="">בחרו סוג שותף</option>
              {Object.entries(PARTNER_TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  שותף {label}
                </option>
              ))}
            </Select>
          </div>
        )}
      </Section>

      <Section title={isRent ? "מחיר השכירות" : "מחיר ומכירה"}>
        <div>
          <Label htmlFor="price" required>{isRent ? "שכירות חודשית" : "מחיר מבוקש"}</Label>
          <div className="relative">
            <Input
              id="price"
              type="text"
              inputMode="numeric"
              required
              value={values.price ? formatNumber(values.price) : ""}
              onChange={(e) => set("price", digitsWithCommasKeepingCaret(e.target))}
              placeholder="0"
              className="ps-10"
            />
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-500">₪</span>
          </div>
        </div>
        {!isRent && (
          <div>
            <Label htmlFor="reasonForSale">סיבת המכירה</Label>
            <Textarea id="reasonForSale" rows={3} maxLength={1000} value={values.reasonForSale} onChange={(e) => set("reasonForSale", e.target.value)} />
          </div>
        )}
      </Section>

      <Section title="תיאור">
        <Textarea
          id="description"
          aria-label="תיאור העסק"
          required
          minLength={10}
          maxLength={10000}
          rows={9}
          value={values.description}
          onChange={(e) => set("description", e.target.value)}
        />
      </Section>

      <Section title="תמונות" hint="התמונה הראשונה היא התמונה הראשית של המודעה">
        <PhotoEditor photos={photos} onChange={setPhotos} />
      </Section>

      {!isRent && (
        <Section title="נתונים פיננסיים" hint="רק טווח המחזור חובה. כל השאר לא חובה">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="revenueRange" required>טווח מחזור שנתי</Label>
              <Select id="revenueRange" value={values.revenueRange} onChange={(e) => set("revenueRange", e.target.value as EditValues["revenueRange"])}>
                <option value="">בחרו טווח</option>
                {REVENUE_RANGE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </div>
            <AmountField id="annualRevenue" label="מחזור שנתי מדויק (₪)" value={values.annualRevenue} onChange={(v) => set("annualRevenue", v)} />
            <AmountField
              id="ownerMonthlyProfit"
              label="רווח נקי חודשי לבעלים (₪)"
              help="כמה נשאר לבעלים בחודש אחרי כל ההוצאות"
              value={values.ownerMonthlyProfit}
              onChange={(v) => set("ownerMonthlyProfit", v)}
            />
            <AmountField id="monthlyRent" label="שכירות חודשית (₪)" value={values.monthlyRent} onChange={(v) => set("monthlyRent", v)} />
            <AmountField
              id="otherMonthlyCosts"
              label="שאר עלויות התפעול החודשיות (₪)"
              help="ללא שכירות"
              value={values.otherMonthlyCosts}
              onChange={(v) => set("otherMonthlyCosts", v)}
            />
            <div>
              <Label htmlFor="trend">מגמת העסק בשנתיים האחרונות</Label>
              <Select id="trend" value={values.trend} onChange={(e) => set("trend", e.target.value as EditValues["trend"])}>
                <option value="">לא צוין</option>
                {TREND_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold text-slate-800">איך להציג את הנתונים במודעה?</legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {VISIBILITY_OPTIONS.map((o) => {
                const selected = values.financialsVisibility === o.value;
                return (
                  <label
                    key={o.value}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 p-4 transition-colors focus-within:ring-2 focus-within:ring-brand-100 ${
                      selected ? "border-brand-600 bg-brand-50" : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="financialsVisibility"
                      checked={selected}
                      onChange={() => set("financialsVisibility", o.value)}
                      className="h-4 w-4 accent-brand-600"
                    />
                    <span className="font-semibold text-slate-900">{o.label}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </Section>
      )}

      <Section title="פרטי יצירת קשר" hint="לא מוצגים במודעה. פניות של קונים מגיעות דרך צוות Ownit.">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="contactName" required>שם מלא</Label>
            <Input id="contactName" required autoComplete="name" value={values.contactName} onChange={(e) => set("contactName", e.target.value)} />
          </div>
          <div>
            <Label htmlFor="contactEmail" required>אימייל</Label>
            <Input id="contactEmail" type="email" required dir="ltr" className="text-right" autoComplete="email" value={values.contactEmail} onChange={(e) => set("contactEmail", e.target.value)} />
          </div>
          <div>
            <Label htmlFor="contactPhone" required>טלפון</Label>
            <Input
              id="contactPhone"
              type="tel"
              inputMode="tel"
              required
              dir="ltr"
              className="text-right"
              autoComplete="tel"
              placeholder="05X-XXXXXXX"
              value={values.contactPhone}
              onChange={(e) => set("contactPhone", e.target.value)}
            />
          </div>
        </div>
      </Section>

      <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/my-businesses" className="text-center text-sm font-semibold text-slate-600 hover:text-slate-900">
          ביטול
        </Link>
        <Button type="submit" disabled={isPending} className="sm:min-w-48">
          {isUploading ? "מעלה תמונות..." : isPending ? "שומר..." : "שמירת השינויים"}
        </Button>
      </div>
    </form>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div>
        <h2 className="text-lg font-bold text-slate-900">{title}</h2>
        {hint && <p className="mt-0.5 text-sm text-slate-500">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function PhotoEditor({ photos, onChange }: { photos: Photo[]; onChange: (photos: Photo[]) => void }) {
  const [tooMany, setTooMany] = useState(false);
  const isFull = photos.length >= MAX_PHOTOS;

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {photos.map((photo, index) => (
          <div key={photo.key} className="relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-100">
            <PhotoPreview photo={photo} />
            {index === 0 ? (
              <span className="absolute bottom-2 start-2 rounded-full bg-brand-600 px-2.5 py-1 text-xs font-semibold text-white">תמונה ראשית</span>
            ) : (
              <button
                type="button"
                onClick={() => onChange([photo, ...photos.filter((p) => p !== photo)])}
                className="absolute bottom-2 start-2 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-slate-800 shadow hover:bg-white"
              >
                קביעה כראשית
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setTooMany(false);
                onChange(photos.filter((p) => p !== photo));
              }}
              aria-label={`הסרת תמונה ${index + 1}`}
              className="absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow transition-colors hover:bg-white hover:text-red-600"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" className="h-4 w-4">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
        ))}

        {!isFull && (
          <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-2 text-center text-slate-500 transition-colors hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-600 text-white">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" className="h-5 w-5">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </span>
            <span className="text-sm font-medium">הוספת תמונות</span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []);
                // Reset so picking the same file again still fires onChange
                e.target.value = "";
                const room = MAX_PHOTOS - photos.length;
                setTooMany(files.length > room);
                onChange([...photos, ...files.slice(0, room).map((file) => ({ key: crypto.randomUUID(), file }))]);
              }}
            />
          </label>
        )}
      </div>
      {tooMany && <ErrorText>{`ניתן לשמור עד ${MAX_PHOTOS} תמונות במודעה`}</ErrorText>}
    </div>
  );
}

function PhotoPreview({ photo }: { photo: Photo }) {
  // A new file's preview URL lives exactly as long as the <img> is mounted (React 19 ref cleanup)
  const previewRef = useCallback(
    (img: HTMLImageElement | null) => {
      if (!img || !photo.file) return;
      const url = URL.createObjectURL(photo.file);
      img.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [photo.file]
  );
  return photo.file ? (
    // eslint-disable-next-line @next/next/no-img-element -- local blob preview, nothing for next/image to optimize
    <img ref={previewRef} alt={photo.file.name} className="h-full w-full object-cover" />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element -- the listing's own photo, shown as a tile
    <img src={photo.url} alt="" className="h-full w-full object-cover" />
  );
}

/** Whole-shekel amount: digits only, shown with thousands separators while typing. */
function AmountField({
  id,
  label,
  help,
  value,
  onChange,
}: {
  id: string;
  label: string;
  help?: string;
  value: string;
  onChange: (digits: string) => void;
}) {
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="text"
        inputMode="numeric"
        dir="ltr"
        className="text-right"
        value={value ? formatNumber(value) : ""}
        onChange={(e) => onChange(digitsWithCommasKeepingCaret(e.target, MAX_AMOUNT_DIGITS))}
        aria-describedby={help ? `${id}-help` : undefined}
      />
      {help && (
        <p id={`${id}-help`} className="mt-1 text-xs text-slate-500">
          {help}
        </p>
      )}
    </div>
  );
}

function CountField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (digits: string) => void }) {
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type="text" inputMode="numeric" value={value} onChange={(e) => onChange(digitsWithCommasKeepingCaret(e.target, 3))} />
    </div>
  );
}
