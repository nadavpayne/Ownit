"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition, type DragEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { updateBusiness } from "@/actions/myBusinesses";
import { Button } from "@/components/ui/Button";
import { DescriptionMeter } from "@/components/business/DescriptionMeter";
import { ErrorText, Input, Label, Select, Textarea, fieldBaseClass } from "@/components/ui/Field";
import { CategoryPicker } from "@/components/ui/CategoryPicker";
import { LocationPicker } from "@/components/ui/LocationPicker";
import { AddressAutocomplete } from "@/components/ui/AddressAutocomplete";
import { formatNumber } from "@/lib/format";
import { digitsWithCommasKeepingCaret } from "@/lib/numberInput";
import { ACCEPTED_IMAGE_TYPES, uploadListingPhoto } from "@/lib/imageUpload";
import { MAX_IMAGE_BYTES } from "@/lib/blobConfig";
import {
  MAX_AMOUNT_DIGITS,
  REVENUE_RANGE_OPTIONS,
  TREND_OPTIONS,
  VISIBILITY_OPTIONS,
  type RevenueRangeValue,
  type TrendValue,
  type VisibilityValue,
} from "@/lib/financials";
import { ADDRESS_PRIVACY_HINT, ADDRESS_PRIVATE_LABEL, ADMIN_STATUS_OPTIONS, PARTNER_TYPE_LABELS, parseListingEdit } from "@/lib/validations/business";

type CategoryGroup = { id: string; name: string; categories: { id: string; name: string }[] };

export type EditValues = {
  title: string;
  categoryId: string;
  cityId: string;
  address: string;
  /** "true" when only the Ownit team sees the address */
  addressPrivate: "true" | "";
  price: string;
  /** "true" when the price isn't disclosed ("מחיר לפי פנייה") */
  priceHidden: "true" | "";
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

export type ListingStatus = "PENDING" | "PUBLISHED" | "REJECTED" | "SOLD";

/** The admin-only "סטטוס ופרסום" values. */
export type AdminValues = { status: ListingStatus; isFeatured: boolean };

/** A photo in the form: one the listing already has, or a new file to upload. The first is the main photo. */
type Photo = { key: string; url: string; file?: undefined } | { key: string; file: File; url?: undefined };

const MAX_PHOTOS = 30;
const MAX_IMAGE_MB = Math.round(MAX_IMAGE_BYTES / (1024 * 1024));
const UNSAVED_WARNING = "יש שינויים שלא נשמרו. לצאת בלי לשמור?";

/**
 * Editing a listing: the same details as the add-business wizard, on one form.
 * Used from "העסקים שלי" and, for admins, in the edit drawer on the listing page
 * (with `admin`, which adds status and "featured"). The listing type can't change.
 */
export function EditBusinessForm({
  businessId,
  type,
  categoryGroups,
  cities,
  directUpload,
  photos: initialPhotos,
  initial,
  admin: initialAdmin,
  onSaved,
  onCancel,
  onDirtyChange,
  returnTo = "/my-businesses",
}: {
  businessId: string;
  type: "SALE" | "PARTNERSHIP" | "FRANCHISE" | "RENT";
  categoryGroups: CategoryGroup[];
  cities: { id: string; name: string }[];
  /** Upload new photos from the browser straight to Blob storage (production) */
  directUpload: boolean;
  photos: string[];
  initial: EditValues;
  admin?: AdminValues;
  /** Default: back to "העסקים שלי" */
  onSaved?: () => void;
  /** Default: a link back to "העסקים שלי" */
  onCancel?: () => void;
  onDirtyChange?: (dirty: boolean) => void;
  /** Where saving or cancelling leads when there's no callback (e.g. back to checkout) */
  returnTo?: string;
}) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [adminValues, setAdminValues] = useState(initialAdmin);
  const [photos, setPhotos] = useState<Photo[]>(() => initialPhotos.map((url) => ({ key: url, url })));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [summary, setSummary] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [uploadProgress, setUploadProgress] = useState<Record<string, number> | null>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const savedRef = useRef(false);
  const isRent = type === "RENT";

  const dirty = useMemo(
    () =>
      JSON.stringify(values) !== JSON.stringify(initial) ||
      JSON.stringify(adminValues) !== JSON.stringify(initialAdmin) ||
      photos.map((p) => p.key).join("\n") !== initialPhotos.join("\n"),
    [values, initial, adminValues, initialAdmin, photos, initialPhotos]
  );

  useEffect(() => onDirtyChange?.(dirty), [dirty, onDirtyChange]);

  // Closing the tab or reloading with unsaved changes asks first
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      if (savedRef.current) return;
      e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = <K extends keyof EditValues>(key: K, value: EditValues[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => (e[key] ? { ...e, [key]: "" } : e));
  };

  function showErrors(fieldErrors: Record<string, string>, message: string) {
    setErrors(fieldErrors);
    setSummary(Object.keys(fieldErrors).length > 1 ? "יש לתקן את השדות המסומנים" : message);
    requestAnimationFrame(() => {
      const first = Object.keys(fieldErrors)[0];
      const field = first ? document.getElementById(first) : null;
      (field ?? summaryRef.current)?.scrollIntoView({ behavior: "smooth", block: "center" });
      field?.focus({ preventScroll: true });
    });
  }

  function cancel() {
    if (dirty && !window.confirm(UNSAVED_WARNING)) return;
    if (onCancel) onCancel();
    else router.push(returnTo);
  }

  function submit() {
    setSummary(null);
    // The same checks the server runs, so most mistakes show before anything is uploaded
    const check = parseListingEdit(type, values);
    if (!check.success) return showErrors(check.fieldErrors, check.error);
    setErrors({});

    const formData = new FormData();
    for (const [key, value] of Object.entries(values)) formData.set(key, value);
    if (adminValues) {
      formData.set("status", adminValues.status);
      formData.set("isFeatured", String(adminValues.isFeatured));
    }

    startTransition(async () => {
      let entries: ({ url: string } | { file: number })[];
      const newPhotos = photos.filter((p) => p.file);
      if (directUpload) {
        // Production: new photos go straight to storage first; the server gets their addresses
        setUploadProgress(newPhotos.length ? Object.fromEntries(newPhotos.map((p) => [p.key, 0])) : null);
        try {
          const urls = await Promise.all(
            photos.map((p) =>
              p.file
                ? uploadListingPhoto(p.file, (percentage) => setUploadProgress((prev) => ({ ...prev, [p.key]: percentage })))
                : Promise.resolve(p.url)
            )
          );
          entries = urls.map((url) => ({ url }));
        } catch {
          showErrors({}, "העלאת התמונות נכשלה. בדקו את החיבור ונסו שוב.");
          return;
        } finally {
          setUploadProgress(null);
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
        showErrors(result.fieldErrors ?? {}, result.error);
        return;
      }
      savedRef.current = true;
      if (onSaved) onSaved();
      else {
        router.push(returnTo === "/my-businesses" ? `/my-businesses?updated=${businessId}` : returnTo);
        router.refresh();
      }
    });
  }

  const uploading = uploadProgress !== null;
  const overallProgress = uploading
    ? Math.round(Object.values(uploadProgress).reduce((a, b) => a + b, 0) / Math.max(Object.keys(uploadProgress).length, 1))
    : 0;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      noValidate
      className="flex flex-col gap-6"
    >
      <div ref={summaryRef} className="scroll-mt-24">
        {summary && (
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {summary}
          </p>
        )}
      </div>

      <Section title="פרטים כלליים">
        <div>
          <Label htmlFor="title" required>כותרת</Label>
          <Input id="title" maxLength={120} value={values.title} onChange={(e) => set("title", e.target.value)} aria-invalid={!!errors.title} />
          <ErrorText>{errors.title}</ErrorText>
        </div>
        <div id="categoryId" tabIndex={-1} className="outline-none">
          <Label required>קטגוריה</Label>
          <CategoryPicker
            groups={categoryGroups}
            value={values.categoryId}
            onChange={(categoryId) => set("categoryId", categoryId)}
            placeholder="בחרו תחום ואז קטגוריה"
            fieldName="קטגוריה"
            fieldClassName={fieldBaseClass}
          />
          <ErrorText>{errors.categoryId}</ErrorText>
        </div>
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
            <ErrorText>{errors.partnerType}</ErrorText>
          </div>
        )}
        {!isRent && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <CountField id="businessAgeYears" label="ותק העסק (שנים)" value={values.businessAgeYears} error={errors.businessAgeYears} onChange={(v) => set("businessAgeYears", v)} />
            <CountField id="employeeCount" label="מספר עובדים" value={values.employeeCount} error={errors.employeeCount} onChange={(v) => set("employeeCount", v)} />
          </div>
        )}
        <div>
          <Label htmlFor="description" required>תיאור העסק</Label>
          <DescriptionMeter text={values.description} />
          <Textarea
            id="description"
            maxLength={10000}
            rows={9}
            value={values.description}
            onChange={(e) => set("description", e.target.value)}
            aria-invalid={!!errors.description}
            aria-describedby="description-help"
          />
          <p id="description-help" className="mt-1 text-xs text-slate-500">{ADDRESS_PRIVACY_HINT}</p>
          <ErrorText>{errors.description}</ErrorText>
        </div>
        {!isRent && (
          <div>
            <Label htmlFor="reasonForSale">סיבת המכירה</Label>
            <Textarea id="reasonForSale" rows={3} maxLength={1000} value={values.reasonForSale} onChange={(e) => set("reasonForSale", e.target.value)} />
            <ErrorText>{errors.reasonForSale}</ErrorText>
          </div>
        )}
      </Section>

      <Section title="מיקום">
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
            <ErrorText>{errors.cityId}</ErrorText>
          </div>
          <div>
            <Label htmlFor="address" required>כתובת מדויקת</Label>
            <AddressAutocomplete
              id="address"
              value={values.address}
              onChange={(address) => set("address", address)}
              cityName={cities.find((c) => c.id === values.cityId)?.name}
              invalid={!!errors.address}
            />
            <label className="mt-2 flex cursor-pointer items-start gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={values.addressPrivate === "true"}
                onChange={(e) => set("addressPrivate", e.target.checked ? "true" : "")}
                className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600"
              />
              <span>{ADDRESS_PRIVATE_LABEL} (בלי הסימון הכתובת מוצגת במודעה לכולם)</span>
            </label>
            <ErrorText>{errors.address}</ErrorText>
          </div>
        </div>
      </Section>

      <Section title="נתונים כספיים" hint={isRent ? undefined : "רק המחיר וטווח המחזור חובה. כל השאר לא חובה"}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <AmountField
              id="price"
              label={isRent ? "שכירות חודשית" : "מחיר מבוקש"}
              required={values.priceHidden !== "true"}
              disabled={values.priceHidden === "true"}
              maxDigits={10}
              value={values.price}
              error={errors.price}
              onChange={(v) => set("price", v)}
            />
            <label className="mt-2 flex cursor-pointer items-start gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={values.priceHidden === "true"}
                onChange={(e) => set("priceHidden", e.target.checked ? "true" : "")}
                className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600"
              />
              <span>לא ניתן לחשוף את המחיר (במודעה יופיע &quot;מחיר לפי פנייה&quot;)</span>
            </label>
          </div>
          {!isRent && (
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
              <ErrorText>{errors.revenueRange}</ErrorText>
            </div>
          )}
        </div>
        {!isRent && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <AmountField id="annualRevenue" label="מחזור שנתי מדויק" value={values.annualRevenue} error={errors.annualRevenue} onChange={(v) => set("annualRevenue", v)} />
              <AmountField
                id="ownerMonthlyProfit"
                label="רווח נקי חודשי לבעלים"
                help="כמה נשאר לבעלים בחודש אחרי כל ההוצאות"
                value={values.ownerMonthlyProfit}
                error={errors.ownerMonthlyProfit}
                onChange={(v) => set("ownerMonthlyProfit", v)}
              />
              <AmountField id="monthlyRent" label="שכירות חודשית" value={values.monthlyRent} error={errors.monthlyRent} onChange={(v) => set("monthlyRent", v)} />
              <AmountField
                id="otherMonthlyCosts"
                label="שאר עלויות התפעול החודשיות"
                help="ללא שכירות"
                value={values.otherMonthlyCosts}
                error={errors.otherMonthlyCosts}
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
          </>
        )}
      </Section>

      <Section title="תמונות" hint="התמונה הראשונה היא התמונה הראשית של המודעה. אפשר לגרור תמונות כדי לשנות את הסדר.">
        <PhotoEditor photos={photos} onChange={setPhotos} progress={uploadProgress} disabled={isPending} />
      </Section>

      {adminValues && (
        <Section title="סטטוס ופרסום" hint="גלוי למנהלים בלבד">
          {adminValues.status === "PENDING" ? (
            <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
              המודעה ממתינה לאישור. מאשרים או דוחים אותה בכפתורים בראש העמוד.
            </p>
          ) : (
            <div>
              <Label htmlFor="status" required>סטטוס המודעה</Label>
              <Select
                id="status"
                value={adminValues.status}
                onChange={(e) => setAdminValues({ ...adminValues, status: e.target.value as ListingStatus })}
              >
                {ADMIN_STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
              <ErrorText>{errors.status}</ErrorText>
            </div>
          )}
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={adminValues.isFeatured}
              onChange={(e) => setAdminValues({ ...adminValues, isFeatured: e.target.checked })}
              className="mt-1 h-4 w-4 accent-brand-600"
            />
            <span>
              <span className="font-semibold text-slate-900">עסק נבחר</span>
              <span className="block text-sm text-slate-500">מוצג ב&quot;עסקים נבחרים&quot; בעמוד הבית כשהמודעה פעילה</span>
            </span>
          </label>
        </Section>
      )}

      <Section title="פרטי קשר" hint="לא מוצגים במודעה. פניות של קונים מגיעות דרך צוות Ownit.">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="contactName" required>שם מלא</Label>
            <Input id="contactName" autoComplete="name" value={values.contactName} onChange={(e) => set("contactName", e.target.value)} aria-invalid={!!errors.contactName} />
            <ErrorText>{errors.contactName}</ErrorText>
          </div>
          <div>
            <Label htmlFor="contactEmail" required>אימייל</Label>
            <Input
              id="contactEmail"
              type="email"
              dir="ltr"
              className="text-right"
              autoComplete="email"
              value={values.contactEmail}
              onChange={(e) => set("contactEmail", e.target.value)}
              aria-invalid={!!errors.contactEmail}
            />
            <ErrorText>{errors.contactEmail}</ErrorText>
          </div>
          <div>
            <Label htmlFor="contactPhone" required>טלפון</Label>
            <Input
              id="contactPhone"
              type="tel"
              inputMode="tel"
              dir="ltr"
              className="text-right"
              autoComplete="tel"
              placeholder="05X-XXXXXXX"
              value={values.contactPhone}
              onChange={(e) => set("contactPhone", e.target.value)}
              aria-invalid={!!errors.contactPhone}
            />
            <ErrorText>{errors.contactPhone}</ErrorText>
          </div>
        </div>
      </Section>

      <div className="sticky bottom-0 -mx-1 flex flex-col-reverse gap-3 border-t border-slate-200 bg-white/95 px-1 py-4 backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <Button type="button" variant="ghost" onClick={cancel} disabled={isPending}>
          ביטול
        </Button>
        <Button type="submit" disabled={isPending} className="sm:min-w-48">
          {uploading ? `מעלה תמונות... ${overallProgress}%` : isPending ? "שומר..." : "שמור"}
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

function PhotoEditor({
  photos,
  onChange,
  progress,
  disabled,
}: {
  photos: Photo[];
  onChange: (photos: Photo[]) => void;
  progress: Record<string, number> | null;
  disabled: boolean;
}) {
  const [notice, setNotice] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [fileOver, setFileOver] = useState(false);
  const isFull = photos.length >= MAX_PHOTOS;

  function addFiles(files: File[]) {
    const problems: string[] = [];
    const valid = files.filter((file) => {
      if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
        problems.push(`"${file.name}" אינו קובץ תמונה נתמך (JPG, PNG, WEBP, GIF, AVIF)`);
        return false;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        problems.push(`"${file.name}" גדול מדי (עד ${MAX_IMAGE_MB}MB)`);
        return false;
      }
      return true;
    });
    const room = MAX_PHOTOS - photos.length;
    if (valid.length > room) problems.push(`ניתן לשמור עד ${MAX_PHOTOS} תמונות במודעה`);
    setNotice(problems.length ? problems.join(" · ") : null);
    if (room > 0 && valid.length > 0) {
      onChange([...photos, ...valid.slice(0, room).map((file) => ({ key: crypto.randomUUID(), file }))]);
    }
  }

  function move(from: number, to: number) {
    if (to < 0 || to >= photos.length || from === to) return;
    const next = [...photos];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  }

  function onGridDrop(e: DragEvent) {
    e.preventDefault();
    setFileOver(false);
    if (e.dataTransfer.files.length > 0 && !dragKey) addFiles(Array.from(e.dataTransfer.files));
  }

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!dragKey && e.dataTransfer.types.includes("Files")) setFileOver(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFileOver(false);
        }}
        onDrop={onGridDrop}
        className={`grid grid-cols-2 gap-3 rounded-xl sm:grid-cols-3 ${fileOver ? "outline-2 outline-offset-4 outline-dashed outline-brand-500" : ""}`}
      >
        {photos.map((photo, index) => {
          const pct = photo.file && progress ? progress[photo.key] : undefined;
          return (
            <div
              key={photo.key}
              draggable={!disabled && confirming !== photo.key}
              onDragStart={(e) => {
                setDragKey(photo.key);
                e.dataTransfer.effectAllowed = "move";
              }}
              onDragEnd={() => setDragKey(null)}
              onDragOver={(e) => {
                if (!dragKey || dragKey === photo.key) return;
                e.preventDefault();
                move(photos.findIndex((p) => p.key === dragKey), index);
              }}
              className={`relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-100 ${dragKey === photo.key ? "opacity-40" : ""} ${disabled ? "" : "cursor-grab active:cursor-grabbing"}`}
            >
              <PhotoPreview photo={photo} />

              {pct !== undefined && (
                <div className="absolute inset-x-0 bottom-0 h-1.5 bg-black/20" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="התקדמות העלאה">
                  <div className="h-full bg-brand-600 transition-[width]" style={{ width: `${pct}%` }} />
                </div>
              )}

              {confirming === photo.key ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-900/75 p-2 text-center text-sm text-white">
                  <span className="font-semibold">להסיר את התמונה?</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirming(null);
                        setNotice(null);
                        onChange(photos.filter((p) => p !== photo));
                      }}
                      className="rounded-full bg-red-600 px-3 py-1 text-xs font-semibold hover:bg-red-700"
                    >
                      הסרה
                    </button>
                    <button type="button" onClick={() => setConfirming(null)} className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-slate-800 hover:bg-white">
                      ביטול
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {index === 0 ? (
                    <span className="absolute bottom-2 start-2 rounded-full bg-brand-600 px-2.5 py-1 text-xs font-semibold text-white">תמונה ראשית</span>
                  ) : (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onChange([photo, ...photos.filter((p) => p !== photo)])}
                      className="absolute bottom-2 start-2 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-slate-800 shadow hover:bg-white"
                    >
                      קביעה כראשית
                    </button>
                  )}
                  <div className="absolute end-2 top-2 flex gap-1">
                    <TileButton label={`העברת תמונה ${index + 1} מקום אחד קדימה`} disabled={disabled || index === 0} onClick={() => move(index, index - 1)}>
                      <path d="M9 6l6 6-6 6" />
                    </TileButton>
                    <TileButton label={`העברת תמונה ${index + 1} מקום אחד אחורה`} disabled={disabled || index === photos.length - 1} onClick={() => move(index, index + 1)}>
                      <path d="M15 6l-6 6 6 6" />
                    </TileButton>
                  </div>
                  <TileButton
                    label={`הסרת תמונה ${index + 1}`}
                    disabled={disabled}
                    onClick={() => setConfirming(photo.key)}
                    className="absolute start-2 top-2 hover:text-red-600"
                  >
                    <path d="M6 6l12 12M18 6L6 18" />
                  </TileButton>
                </>
              )}
            </div>
          );
        })}

        {!isFull && (
          <label
            className={`flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-2 text-center transition-colors focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100 ${
              fileOver ? "border-brand-500 bg-brand-50 text-brand-700" : "border-slate-300 bg-slate-50 text-slate-500 hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700"
            }`}
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-600 text-white">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" className="h-5 w-5">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </span>
            <span className="text-sm font-medium">הוספת תמונות</span>
            <span className="text-xs">או גררו לכאן · עד {MAX_IMAGE_MB}MB לתמונה</span>
            <input
              type="file"
              accept={ACCEPTED_IMAGE_TYPES.join(",")}
              multiple
              disabled={disabled}
              className="sr-only"
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []);
                // Reset so picking the same file again still fires onChange
                e.target.value = "";
                addFiles(files);
              }}
            />
          </label>
        )}
      </div>
      <ErrorText>{notice}</ErrorText>
    </div>
  );
}

function TileButton({
  label,
  disabled,
  onClick,
  className = "",
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow transition-colors hover:bg-white disabled:opacity-40 ${className}`}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
        {children}
      </svg>
    </button>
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
    <img ref={previewRef} alt={photo.file.name} draggable={false} className="h-full w-full object-cover" />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element -- the listing's own photo, shown as a tile
    <img src={photo.url} alt="" draggable={false} className="h-full w-full object-cover" />
  );
}

/** Whole-shekel amount: digits only, shown with ₪ and thousands separators while typing, stored as plain digits. */
function AmountField({
  id,
  label,
  help,
  required,
  disabled,
  error,
  maxDigits = MAX_AMOUNT_DIGITS,
  value,
  onChange,
}: {
  id: string;
  label: string;
  help?: string;
  required?: boolean;
  disabled?: boolean;
  error?: string;
  maxDigits?: number;
  value: string;
  onChange: (digits: string) => void;
}) {
  return (
    <div>
      <Label htmlFor={id} required={required}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          type="text"
          inputMode="numeric"
          className="ps-10"
          placeholder="0"
          value={value ? formatNumber(value) : ""}
          onChange={(e) => onChange(digitsWithCommasKeepingCaret(e.target, maxDigits))}
          disabled={disabled}
          aria-invalid={!!error}
          aria-describedby={help ? `${id}-help` : undefined}
        />
        <span aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-500">₪</span>
      </div>
      {help && (
        <p id={`${id}-help`} className="mt-1 text-xs text-slate-500">
          {help}
        </p>
      )}
      <ErrorText>{error}</ErrorText>
    </div>
  );
}

function CountField({ id, label, value, error, onChange }: { id: string; label: string; value: string; error?: string; onChange: (digits: string) => void }) {
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type="text" inputMode="numeric" value={value} onChange={(e) => onChange(digitsWithCommasKeepingCaret(e.target, 3))} aria-invalid={!!error} />
      <ErrorText>{error}</ErrorText>
    </div>
  );
}
