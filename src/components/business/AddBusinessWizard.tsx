"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createBusiness } from "@/actions/business";
import { Button } from "@/components/ui/Button";
import { Input, Label, Select, Textarea, ErrorText } from "@/components/ui/Field";
import { StepIndicator } from "@/components/business/StepIndicator";

type CategoryGroup = { id: string; name: string; categories: { id: string; name: string }[] };
type City = { id: string; name: string };

type WizardState = {
  type: "SALE" | "PARTNERSHIP" | "FRANCHISE" | "";
  categoryId: string;
  title: string;
  cityId: string;
  address: string;
  reasonForSale: string;
  price: string;
  description: string;
  mainImage: File | null;
  galleryImages: File[];
  annualRevenue: string;
  avgMonthlyIncome: string;
  monthlyOperatingCosts: string;
  hasProfitLossReport: "" | "true" | "false";
  businessAgeYears: string;
  employeeCount: string;
  partnerType: "INVESTOR" | "ACTIVE" | "SILENT" | "";
};

const INITIAL_STATE: WizardState = {
  type: "",
  categoryId: "",
  title: "",
  cityId: "",
  address: "",
  reasonForSale: "",
  price: "",
  description: "",
  mainImage: null,
  galleryImages: [],
  annualRevenue: "",
  avgMonthlyIncome: "",
  monthlyOperatingCosts: "",
  hasProfitLossReport: "",
  businessAgeYears: "",
  employeeCount: "",
  partnerType: "",
};

const TYPE_OPTIONS = [
  { value: "SALE", title: "עסק למכירה", desc: "אני מוכר/ת עסק קיים" },
  { value: "PARTNERSHIP", title: "שותפות", desc: "אני מחפש/ת שותף לעסק" },
  { value: "FRANCHISE", title: "זכיינות", desc: "אני מציע/ה זכיינות" },
] as const;

const PARTNER_TYPE_OPTIONS = [
  { value: "INVESTOR", title: "שותף משקיע", desc: "מביא הון, לא מעורב בניהול השוטף" },
  { value: "ACTIVE", title: "שותף פעיל", desc: "מעורב בניהול היום-יומי של העסק" },
  { value: "SILENT", title: "שותף שקט", desc: "לא מעורב בניהול ולא נראה כלפי חוץ" },
] as const;

export function AddBusinessWizard({
  categoryGroups,
  cities,
  userEmail,
  userPhone,
}: {
  categoryGroups: CategoryGroup[];
  cities: City[];
  userEmail: string;
  userPhone: string | null;
}) {
  const router = useRouter();
  const [state, setState] = useState<WizardState>(INITIAL_STATE);
  const [stepIndex, setStepIndex] = useState(0);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const update = <K extends keyof WizardState>(key: K, value: WizardState[K]) =>
    setState((s) => ({ ...s, [key]: value }));

  const steps = useMemo(() => {
    const base = [
      "type",
      "category",
      "title",
      "location",
      "contact",
      "reason",
      "price",
      "description",
      "images",
      "financials",
    ] as const;
    return state.type === "PARTNERSHIP" ? [...base, "partner"] : base;
  }, [state.type]);

  const stepId = steps[stepIndex];
  const isLastStep = stepIndex === steps.length - 1;

  function canGoNext(): boolean {
    switch (stepId) {
      case "type":
        return state.type !== "";
      case "category":
        return state.categoryId !== "";
      case "title":
        return state.title.trim().length >= 3;
      case "location":
        return state.cityId !== "";
      case "price":
        return Number(state.price) > 0;
      case "description":
        return state.description.trim().length >= 10;
      case "partner":
        return state.partnerType !== "";
      default:
        return true;
    }
  }

  function goNext() {
    if (!canGoNext()) return;
    if (isLastStep) {
      submit();
    } else {
      setStepIndex((i) => i + 1);
    }
  }

  function goBack() {
    setStepIndex((i) => Math.max(0, i - 1));
  }

  function submit() {
    setSubmitError(null);
    const formData = new FormData();
    formData.set("type", state.type);
    formData.set("categoryId", state.categoryId);
    formData.set("title", state.title);
    formData.set("cityId", state.cityId);
    formData.set("address", state.address);
    formData.set("reasonForSale", state.reasonForSale);
    formData.set("price", state.price);
    formData.set("description", state.description);
    if (state.partnerType) formData.set("partnerType", state.partnerType);

    if (state.annualRevenue) formData.set("annualRevenue", state.annualRevenue);
    if (state.avgMonthlyIncome) formData.set("avgMonthlyIncome", state.avgMonthlyIncome);
    if (state.monthlyOperatingCosts) formData.set("monthlyOperatingCosts", state.monthlyOperatingCosts);
    if (state.hasProfitLossReport) formData.set("hasProfitLossReport", state.hasProfitLossReport);
    if (state.businessAgeYears) formData.set("businessAgeYears", state.businessAgeYears);
    if (state.employeeCount) formData.set("employeeCount", state.employeeCount);

    if (state.mainImage) formData.set("mainImage", state.mainImage);
    state.galleryImages.forEach((file) => formData.append("galleryImages", file));

    startTransition(async () => {
      const result = await createBusiness(formData);
      if (!result.success) {
        setSubmitError(result.error);
        return;
      }
      router.push(`/businesses/${result.businessId}?created=1`);
    });
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <StepIndicator current={stepIndex} total={steps.length} />

      <div className="min-h-[320px]">
        {stepId === "type" && (
          <StepShell title="איזה מסלול הכי מתאים לך?">
            <div className="flex flex-col gap-3">
              {TYPE_OPTIONS.map((option) => (
                <ChoiceCard
                  key={option.value}
                  selected={state.type === option.value}
                  title={option.title}
                  desc={option.desc}
                  onClick={() => update("type", option.value)}
                />
              ))}
            </div>
          </StepShell>
        )}

        {stepId === "category" && (
          <StepShell title="לאיזו קטגוריה שייך העסק?">
            <Select
              value={state.categoryId}
              onChange={(e) => update("categoryId", e.target.value)}
            >
              <option value="">בחרו קטגוריה</option>
              {categoryGroups.map((group) => (
                <optgroup key={group.id} label={group.name}>
                  {group.categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </Select>
          </StepShell>
        )}

        {stepId === "title" && (
          <StepShell title="איך נקרא לעסק שלך?" hint="כותרת קצרה וברורה מושכת יותר קונים">
            <Input
              value={state.title}
              onChange={(e) => update("title", e.target.value)}
              placeholder='לדוגמה: "פיצריה פעילה במרכז העיר"'
              autoFocus
            />
          </StepShell>
        )}

        {stepId === "location" && (
          <StepShell title="איפה העסק נמצא?">
            <div className="flex flex-col gap-4">
              <div>
                <Label htmlFor="cityId" required>עיר</Label>
                <Select id="cityId" value={state.cityId} onChange={(e) => update("cityId", e.target.value)}>
                  <option value="">בחרו עיר</option>
                  {cities.map((city) => (
                    <option key={city.id} value={city.id}>
                      {city.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="address">כתובת מדויקת (לא חובה)</Label>
                <Input
                  id="address"
                  value={state.address}
                  onChange={(e) => update("address", e.target.value)}
                  placeholder="רחוב ומספר"
                />
              </div>
            </div>
          </StepShell>
        )}

        {stepId === "contact" && (
          <StepShell title="פרטי יצירת קשר" hint="אלו הפרטים שקונים יראו כדי ליצור איתך קשר">
            <div className="flex flex-col gap-3">
              <ReadOnlyField label="אימייל" value={userEmail} />
              <ReadOnlyField label="טלפון" value={userPhone || "לא הוגדר בפרופיל"} />
            </div>
          </StepShell>
        )}

        {stepId === "reason" && (
          <StepShell title="מה סיבת המכירה?" hint="לא חובה, אך שקיפות בונה אמון עם קונים">
            <Textarea
              value={state.reasonForSale}
              onChange={(e) => update("reasonForSale", e.target.value)}
              rows={4}
              placeholder="לדוגמה: מעבר דירה, פרישה, מיזוג עסקים..."
            />
          </StepShell>
        )}

        {stepId === "price" && (
          <StepShell title="מה מחיר המכירה?">
            <div className="relative">
              <Input
                type="number"
                min={0}
                value={state.price}
                onChange={(e) => update("price", e.target.value)}
                placeholder="0"
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">₪</span>
            </div>
          </StepShell>
        )}

        {stepId === "description" && (
          <StepShell title="ספרו על העסק במילים שלכם">
            <Textarea
              value={state.description}
              onChange={(e) => update("description", e.target.value)}
              rows={6}
              placeholder="תארו את העסק, מה מיוחד בו, מה כלול בעסקה..."
            />
          </StepShell>
        )}

        {stepId === "images" && (
          <StepShell title="הוסיפו תמונות" hint="עסקים עם תמונות איכותיות מקבלים הרבה יותר פניות">
            <div className="flex flex-col gap-5">
              <div>
                <Label>תמונה ראשית</Label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => update("mainImage", e.target.files?.[0] ?? null)}
                  className="block w-full text-sm text-slate-600"
                />
                {state.mainImage && (
                  <p className="mt-1.5 text-sm text-emerald-600">נבחרה: {state.mainImage.name}</p>
                )}
              </div>
              <div>
                <Label>גלריית תמונות נוספות</Label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => update("galleryImages", Array.from(e.target.files ?? []))}
                  className="block w-full text-sm text-slate-600"
                />
                {state.galleryImages.length > 0 && (
                  <p className="mt-1.5 text-sm text-emerald-600">
                    נבחרו {state.galleryImages.length} תמונות
                  </p>
                )}
              </div>
            </div>
          </StepShell>
        )}

        {stepId === "financials" && (
          <StepShell title="נתונים פיננסיים" hint="לא חובה — אפשר לדלג ולהשלים מאוחר יותר">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="annualRevenue">מחזור שנתי (₪)</Label>
                <Input id="annualRevenue" type="number" min={0} value={state.annualRevenue} onChange={(e) => update("annualRevenue", e.target.value)} />
              </div>
              <div>
                <Label htmlFor="avgMonthlyIncome">הכנסה חודשית ממוצעת (₪)</Label>
                <Input id="avgMonthlyIncome" type="number" min={0} value={state.avgMonthlyIncome} onChange={(e) => update("avgMonthlyIncome", e.target.value)} />
              </div>
              <div>
                <Label htmlFor="monthlyOperatingCosts">עלויות תפעול חודשיות (₪)</Label>
                <Input id="monthlyOperatingCosts" type="number" min={0} value={state.monthlyOperatingCosts} onChange={(e) => update("monthlyOperatingCosts", e.target.value)} />
              </div>
              <div>
                <Label htmlFor="businessAgeYears">ותק העסק (שנים)</Label>
                <Input id="businessAgeYears" type="number" min={0} value={state.businessAgeYears} onChange={(e) => update("businessAgeYears", e.target.value)} />
              </div>
              <div>
                <Label htmlFor="employeeCount">מספר עובדים</Label>
                <Input id="employeeCount" type="number" min={0} value={state.employeeCount} onChange={(e) => update("employeeCount", e.target.value)} />
              </div>
              <div>
                <Label htmlFor="hasProfitLossReport">יש דוח רווח והפסד?</Label>
                <Select
                  id="hasProfitLossReport"
                  value={state.hasProfitLossReport}
                  onChange={(e) => update("hasProfitLossReport", e.target.value as WizardState["hasProfitLossReport"])}
                >
                  <option value="">לא צוין</option>
                  <option value="true">יש</option>
                  <option value="false">אין</option>
                </Select>
              </div>
            </div>
          </StepShell>
        )}

        {stepId === "partner" && (
          <StepShell title="איזה סוג שותף אתם מחפשים?">
            <div className="flex flex-col gap-3">
              {PARTNER_TYPE_OPTIONS.map((option) => (
                <ChoiceCard
                  key={option.value}
                  selected={state.partnerType === option.value}
                  title={option.title}
                  desc={option.desc}
                  onClick={() => update("partnerType", option.value)}
                />
              ))}
            </div>
          </StepShell>
        )}
      </div>

      <ErrorText>{submitError}</ErrorText>

      <div className="mt-8 flex items-center justify-between">
        <Button variant="ghost" onClick={goBack} disabled={stepIndex === 0 || isPending}>
          חזרה
        </Button>
        <Button onClick={goNext} disabled={!canGoNext() || isPending}>
          {isPending ? "שולח..." : isLastStep ? "פרסום העסק" : "הבא"}
        </Button>
      </div>
    </div>
  );
}

function StepShell({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h2 className="text-xl font-bold text-slate-900">{title}</h2>
      {hint && <p className="mt-1 text-sm text-slate-500">{hint}</p>}
      <div className="mt-5">{children}</div>
    </div>
  );
}

function ChoiceCard({
  title,
  desc,
  selected,
  onClick,
}: {
  title: string;
  desc: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl border-2 p-4 text-right transition-colors ${
        selected ? "border-brand-600 bg-brand-50" : "border-slate-200 hover:border-slate-300"
      }`}
    >
      <p className="font-semibold text-slate-900">{title}</p>
      <p className="mt-1 text-sm text-slate-500">{desc}</p>
    </button>
  );
}

function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-4 py-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="font-medium text-slate-900">{value}</p>
    </div>
  );
}
