"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";
import { startCheckout, type StartCheckoutResult } from "@/actions/checkout";
import { createBusiness } from "@/actions/business";
import { PAYMENTS_ENABLED } from "@/lib/payments/enabled";
import type { PlanId } from "@/lib/pricing";
import { trackEvent } from "@/lib/trackEvent";
import { trackMetaEvent, trackMetaEventBeforeLeaving } from "@/lib/metaPixel";
import {
  INITIAL_CHECKOUT_CHOICE,
  WizardCheckout,
  type CheckoutChoice,
} from "@/components/checkout/WizardCheckout";
import { WizardListingPreview } from "@/components/business/WizardListingPreview";
import { Button } from "@/components/ui/Button";
import { Input, Label, Select, Textarea, ErrorText, fieldBaseClass } from "@/components/ui/Field";
import { CategoryPicker } from "@/components/ui/CategoryPicker";
import { LocationPicker } from "@/components/ui/LocationPicker";
import { AddressAutocomplete } from "@/components/ui/AddressAutocomplete";
import { DescriptionMeter } from "@/components/business/DescriptionMeter";
import { MainImageTip } from "@/components/business/MainImageTip";
import { StepIndicator } from "@/components/business/StepIndicator";
import { VerifiedBadge } from "@/components/business/VerifiedBadge";
import { PublishAuthStep } from "@/components/business/PublishAuthStep";
import { CalculatorDialog } from "@/components/calculator/CalculatorDialog";
import { CalculatorIcon } from "@/components/calculator/CalculatorIcon";
import type { CalculatorApplied, CalculatorPrefill } from "@/components/calculator/ValuationCalculator";
import { formatNumber } from "@/lib/format";
import { ageOptionForYears } from "@/lib/valuation";
import type { GroupComparables } from "@/lib/valuationQueries";
import { digitsWithCommasKeepingCaret } from "@/lib/numberInput";
import { appendTrafficSource } from "@/lib/trafficSource";
import {
  MAX_AMOUNT_DIGITS,
  MAX_VERIFICATION_FILES,
  REVENUE_RANGE_OPTIONS,
  TREND_OPTIONS,
  VERIFICATION_ACCEPT,
  VISIBILITY_OPTIONS,
  revenueRangeFor,
  verificationExtension,
  verificationFileError,
  type RevenueRangeValue,
  type TrendValue,
  type VisibilityValue,
} from "@/lib/financials";
import {
  ADDRESS_PRIVACY_HINT,
  ADDRESS_PRIVATE_LABEL,
  CONTACT_ERRORS,
  isValidEmail,
  isValidIsraeliPhone,
  normalizeIsraeliPhone,
} from "@/lib/validations/business";

type CategoryGroup = { id: string; slug: string; name: string; categories: { id: string; name: string }[] };
type City = { id: string; name: string };

type WizardState = {
  type: "SALE" | "PARTNERSHIP" | "FRANCHISE" | "RENT" | "";
  categoryId: string;
  title: string;
  cityId: string;
  address: string;
  addressPrivate: boolean;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  useCustomContact: boolean;
  reasonForSale: string;
  price: string;
  /** "לא ניתן לחשוף את המחיר": the listing shows "מחיר לפי פנייה" */
  priceHidden: boolean;
  description: string;
  mainImage: File | null;
  galleryImages: File[];
  businessAgeYears: string;
  employeeCount: string;
  revenueRange: RevenueRangeValue | "";
  annualRevenue: string;
  ownerMonthlyProfit: string;
  monthlyRent: string;
  otherMonthlyCosts: string;
  trend: TrendValue | "";
  financialsVisibility: VisibilityValue;
  verificationDocuments: File[];
  partnerType: "INVESTOR" | "ACTIVE" | "SILENT" | "";
};

type ContactField = "contactName" | "contactEmail" | "contactPhone";

type FileField = "mainImage" | "galleryImages" | "verificationDocuments";

// The wizard's answers survive a refresh in this tab. Files can't be stored there,
// so photos and documents have to be added again after one.
// v2: the 5-step layout; a draft saved by the 10-step form would restore to the wrong step
const DRAFT_KEY = "addBusinessDraft:v2";

type Draft = {
  state: Omit<WizardState, FileField>;
  stepIndex: number;
  hadFiles: boolean;
};

function readDraft(): Draft | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}

function saveDraft(draft: Draft) {
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Storage full or blocked: the wizard still works, just without a draft
  }
}

function clearDraft() {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    // Nothing to clear
  }
}

const IMAGE_EXTENSIONS: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
};

/** Upload path extension from the photo's type; the upload route only accepts these. */
function imageExtension(file: File): string {
  return IMAGE_EXTENSIONS[file.type] ?? ".jpg";
}

const INITIAL_STATE: WizardState = {
  type: "",
  categoryId: "",
  title: "",
  cityId: "",
  address: "",
  addressPrivate: false,
  contactName: "",
  contactEmail: "",
  contactPhone: "",
  useCustomContact: false,
  reasonForSale: "",
  price: "",
  priceHidden: false,
  description: "",
  mainImage: null,
  galleryImages: [],
  businessAgeYears: "",
  employeeCount: "",
  revenueRange: "",
  annualRevenue: "",
  ownerMonthlyProfit: "",
  monthlyRent: "",
  otherMonthlyCosts: "",
  trend: "",
  financialsVisibility: "RANGE",
  verificationDocuments: [],
  partnerType: "",
};

type Section =
  | "type" | "category" | "title" | "partner"
  | "location" | "description" | "reason"
  | "price" | "financials"
  | "images"
  | "contact";

// Five screens, each a group of related sections; every field of the old 10-step flow is still asked
const STEPS: readonly { id: string; sections: readonly Section[] }[] = [
  { id: "business", sections: ["type", "category", "title", "partner"] },
  { id: "place", sections: ["location", "description", "reason"] },
  { id: "money", sections: ["price", "financials"] },
  { id: "images", sections: ["images"] },
  { id: "contact", sections: ["contact"] },
];

function stepsFor(type: WizardState["type"]) {
  return STEPS.map((step) => ({
    ...step,
    sections: step.sections.filter(
      (section) =>
        (section !== "partner" || type === "PARTNERSHIP") &&
        // A rental has no reason for sale and no business financials to report
        (type !== "RENT" || (section !== "reason" && section !== "financials"))
    ),
  }));
}

const TYPE_OPTIONS = [
  { value: "SALE", title: "עסק למכירה", desc: "אני מוכר/ת עסק קיים" },
  { value: "PARTNERSHIP", title: "שותפות", desc: "אני מחפש/ת שותף לעסק" },
  { value: "FRANCHISE", title: "זכיינות", desc: "אני מציע/ה זכיינות" },
  { value: "RENT", title: "עסק / שטח להשכרה", desc: "אני משכיר/ה עסק או שטח" },
] as const;

const PARTNER_TYPE_OPTIONS = [
  { value: "INVESTOR", title: "שותף משקיע", desc: "מביא הון, לא מעורב בניהול השוטף" },
  { value: "ACTIVE", title: "שותף פעיל", desc: "מעורב בניהול היום-יומי של העסק" },
  { value: "SILENT", title: "שותף שקט", desc: "לא מעורב בניהול ולא נראה כלפי חוץ" },
] as const;

export function AddBusinessWizard({
  categoryGroups,
  cities,
  comparables,
  userFullName,
  userEmail,
  userPhone,
  isSignedIn,
  directUpload,
  initialPlan,
  fastFull,
}: {
  categoryGroups: CategoryGroup[];
  cities: City[];
  /** Listings per category group, for the valuation calculator on the price step */
  comparables: Record<string, GroupComparables>;
  userFullName: string;
  userEmail: string;
  userPhone: string | null;
  /**
   * Visitors who aren't signed in fill in the whole wizard too; "פרסום העסק" then
   * shows a sign-up / sign-in screen in place (PublishAuthStep) and publishes once they're in.
   */
  isSignedIn: boolean;
  /** Upload files from the browser straight to Blob storage (production). */
  directUpload: boolean;
  /** The package chosen before the wizard (/add-business?plan=…) */
  initialPlan?: PlanId;
  /** No מכירה מהירה slot is free: the plan step shows it as full */
  fastFull?: boolean;
}) {
  const router = useRouter();

  const accountContact = {
    contactName: userFullName.trim(),
    contactEmail: userEmail.trim(),
    contactPhone: normalizeIsraeliPhone(userPhone ?? ""),
  };

  const [state, setState] = useState<WizardState>(() => ({ ...INITIAL_STATE, ...accountContact }));
  const [contactTouched, setContactTouched] = useState<Partial<Record<ContactField, boolean>>>({});
  const [stepIndex, setStepIndex] = useState(0);
  const formTopRef = useRef<HTMLDivElement>(null);
  // Set by "הבא" / "חזרה" only, so restoring a draft never moves the page
  const scrollOnStepChange = useRef(false);

  // After the new step has rendered: scrolling before that is cut short when the page height changes
  useEffect(() => {
    if (!scrollOnStepChange.current) return;
    scrollOnStepChange.current = false;
    const top = formTopRef.current;
    // Only when the visitor had scrolled past the top of the form
    if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [stepIndex]);
  const [signedIn, setSignedIn] = useState(isSignedIn);
  const [showAuth, setShowAuth] = useState(false);
  // After the last details step: plan and order summary, then the payment (components/checkout/WizardCheckout)
  const [showCheckout, setShowCheckout] = useState(false);
  // Payments off: "פרסום העסק" saves the listing directly (publishFree)
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // A package picked on /pricing or /checkout arrives preselected
  const [checkoutChoice, setCheckoutChoice] = useState<CheckoutChoice>({ ...INITIAL_CHECKOUT_CHOICE, planId: initialPlan ?? INITIAL_CHECKOUT_CHOICE.planId });
  const [calculatorOpen, setCalculatorOpen] = useState(false);
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [filesNotRestored, setFilesNotRestored] = useState(false);

  // Bring back a draft from before a refresh. After hydration, since the server
  // render can't see sessionStorage.
  useEffect(() => {
    const draft = readDraft();
    if (draft?.state) {
      const restored: WizardState = { ...INITIAL_STATE, ...draft.state };
      // Contact details that come from the account are taken fresh from it
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore; the server render can't read sessionStorage
      setState(isSignedIn && !restored.useCustomContact ? { ...restored, ...accountContact } : restored);
      setStepIndex(Math.min(Math.max(0, draft.stepIndex), stepsFor(restored.type).length - 1));
      setFilesNotRestored(draft.hadFiles);
    }
    setDraftLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on mount
  }, []);

  useEffect(() => {
    // Not before the draft is read, or the empty form would overwrite it
    if (!draftLoaded) return;
    const { mainImage, galleryImages, verificationDocuments, ...rest } = state;
    saveDraft({
      state: rest,
      stepIndex,
      hadFiles: !!mainImage || galleryImages.length > 0 || verificationDocuments.length > 0,
    });
  }, [state, stepIndex, draftLoaded]);

  const update =<K extends keyof WizardState>(key: K, value: WizardState[K]) =>
    setState((s) => ({ ...s, [key]: value }));

  const contactErrors: Record<ContactField, string | null> = {
    contactName: state.contactName.trim().length >= 2 ? null : CONTACT_ERRORS.contactName,
    contactEmail: isValidEmail(state.contactEmail) ? null : CONTACT_ERRORS.contactEmail,
    contactPhone: isValidIsraeliPhone(state.contactPhone) ? null : CONTACT_ERRORS.contactPhone,
  };

  // Account details stay locked unless the user opts into custom contact details —
  // except when the account value itself is missing/invalid, so the user isn't stuck.
  const isContactLocked = (field: ContactField) =>
    !state.useCustomContact &&
    (field === "contactName"
      ? accountContact.contactName.length >= 2
      : field === "contactEmail"
        ? isValidEmail(accountContact.contactEmail)
        : isValidIsraeliPhone(accountContact.contactPhone));

  function setUseCustomContact(useCustomContact: boolean) {
    setState((s) => ({
      ...s,
      useCustomContact,
      ...(useCustomContact
        ? { contactName: "", contactEmail: "", contactPhone: "" }
        : accountContact),
    }));
    setContactTouched({});
  }

  function contactFieldProps(field: ContactField) {
    return {
      id: field,
      value: state[field],
      locked: isContactLocked(field),
      error: contactTouched[field] ? contactErrors[field] : null,
      onChange: (value: string) => update(field, value),
      onBlur: () => setContactTouched((t) => ({ ...t, [field]: true })),
    };
  }

  const steps = useMemo(() => stepsFor(state.type), [state.type]);

  // listing_step: once per step per visit, when it's on screen (after any draft is restored).
  // A ref of sent steps, so going back and forth and React's dev double-run don't repeat it.
  const trackedSteps = useRef(new Set<number>());
  useEffect(() => {
    if (!draftLoaded || trackedSteps.current.has(stepIndex)) return;
    trackedSteps.current.add(stepIndex);
    if (stepIndex === 0) trackEvent("listing_started", {});
    trackEvent("listing_step", { step_number: stepIndex + 1, step_name: steps[stepIndex].id, listing_type: state.type || "unset" });
  }, [draftLoaded, stepIndex, steps, state.type]);

  const sections = steps[stepIndex].sections;
  const has = (section: Section) => sections.includes(section);
  const isLastStep = stepIndex === steps.length - 1;

  function canGoNext(): boolean {
    return sections.every(sectionValid);
  }

  function sectionValid(section: Section): boolean {
    switch (section) {
      case "type":
        return state.type !== "";
      case "category":
        return state.categoryId !== "";
      case "title":
        return state.title.trim().length >= 3;
      case "location":
        return state.cityId !== "" && state.address.trim().length >= 3;
      case "contact":
        return Object.values(contactErrors).every((error) => error === null);
      case "price":
        return state.priceHidden || Number(state.price) > 0;
      case "description":
        return state.description.trim().length >= 10;
      case "financials":
        return state.revenueRange !== "";
      case "partner":
        return state.partnerType !== "";
      default:
        return true;
    }
  }

  function goNext() {
    if (!canGoNext()) return;
    if (isLastStep) {
      if (signedIn) continueToPublish();
      else setShowAuth(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      setStepIndex((i) => i + 1);
      scrollOnStepChange.current = true;
    }
  }

  function goBack() {
    setStepIndex((i) => Math.max(0, i - 1));
    scrollOnStepChange.current = true;
  }

  /** What the calculator can start from: everything the wizard already knows that maps to it. */
  function calculatorPrefill(): CalculatorPrefill {
    const ageYears = state.businessAgeYears === "" ? null : Number(state.businessAgeYears);
    return {
      groupId: categoryGroups.find((g) => g.categories.some((c) => c.id === state.categoryId))?.id,
      cityId: state.cityId || undefined,
      revenue: state.annualRevenue || undefined,
      monthlyProfit: state.ownerMonthlyProfit || undefined,
      age: ageYears === null ? undefined : ageOptionForYears(ageYears),
      trend: state.trend || undefined,
    };
  }

  function applyCalculatorPrice(applied: CalculatorApplied) {
    setState((s) => {
      // The figures typed into the calculator fill the financials step, but only
      // where it's still empty, so nothing the user entered there is overwritten
      const annualRevenue = s.annualRevenue || applied.revenue;
      return {
        ...s,
        price: String(applied.price),
        priceHidden: false,
        annualRevenue,
        revenueRange: s.revenueRange || (annualRevenue ? revenueRangeFor(Number(annualRevenue)) : ""),
        ownerMonthlyProfit: s.ownerMonthlyProfit || applied.monthlyProfit,
        trend: s.trend || applied.trend,
      };
    });
  }

  function closeCalculator() {
    setCalculatorOpen(false);
    // Back where the user was: on the price field
    requestAnimationFrame(() => document.getElementById("price")?.focus());
  }

  /** "לתשלום": saves the listing with the chosen plan and starts its payment. */
  async function checkout(choice: CheckoutChoice): Promise<StartCheckoutResult> {
    const formData = await listingFormData();
    if (typeof formData === "string") return { success: false, error: formData };

    formData.set("planId", choice.planId);
    formData.set("installments", String(choice.installments));
    formData.set("termsAccepted", String(choice.termsAccepted));

    const result = await startCheckout(formData);
    if (result.success) {
      // The listing is saved now; the payment page (a full page load) comes next
      await trackMetaEventBeforeLeaving("SubmitApplication");
      clearDraft();
      // Not when leaving for the payment page: leaving cancels the refresh, and Next then reloads
      // /add-business in its place, which wins over the payment page (seen on phones, 28.11.2026)
      if (!result.checkoutUrl) router.refresh();
    }
    return result;
  }

  /** Payments off (live site): saves the listing as-is and opens its page, as before checkout existed. */
  async function publishFree() {
    setSubmitting(true);
    setSubmitError(null);
    const formData = await listingFormData();
    const result = typeof formData === "string" ? { success: false as const, error: formData } : await createBusiness(formData);
    if (!result.success) {
      setSubmitError(result.error);
      setSubmitting(false);
      return;
    }
    trackEvent("listing_submitted", {});
    trackMetaEvent("SubmitApplication");
    clearDraft();
    // The bare-id URL redirects to the listing's canonical address, keeping ?created=1
    router.push(`/businesses/${result.businessId}?created=1`);
    router.refresh();
  }

  /** After the last step (and sign-in): the plan and payment screens, or straight to publishing. */
  function continueToPublish() {
    if (PAYMENTS_ENABLED) {
      trackMetaEvent("InitiateCheckout");
      setShowCheckout(true);
    }
    else void publishFree();
  }

  /** The listing's fields and files as FormData, with photos uploaded first when needed; an error message if that failed. */
  async function listingFormData(): Promise<FormData | string> {
    const formData = new FormData();
    appendTrafficSource(formData);
    formData.set("type", state.type);
    formData.set("categoryId", state.categoryId);
    formData.set("title", state.title);
    formData.set("cityId", state.cityId);
    formData.set("address", state.address);
    formData.set("addressPrivate", String(state.addressPrivate));
    formData.set("contactName", state.contactName);
    formData.set("contactEmail", state.contactEmail);
    formData.set("contactPhone", state.contactPhone);
    // A visitor who signed in at the end typed these details for this listing
    formData.set("useCustomContact", String(state.useCustomContact || !isSignedIn));
    formData.set("reasonForSale", state.reasonForSale);
    formData.set("price", state.priceHidden ? "" : state.price);
    formData.set("priceHidden", String(state.priceHidden));
    formData.set("description", state.description);
    if (state.partnerType) formData.set("partnerType", state.partnerType);

    if (state.businessAgeYears) formData.set("businessAgeYears", state.businessAgeYears);
    if (state.employeeCount) formData.set("employeeCount", state.employeeCount);
    formData.set("revenueRange", state.revenueRange);
    if (state.annualRevenue) formData.set("annualRevenue", state.annualRevenue);
    if (state.ownerMonthlyProfit) formData.set("ownerMonthlyProfit", state.ownerMonthlyProfit);
    if (state.monthlyRent) formData.set("monthlyRent", state.monthlyRent);
    if (state.otherMonthlyCosts) formData.set("otherMonthlyCosts", state.otherMonthlyCosts);
    if (state.trend) formData.set("trend", state.trend);
    formData.set("financialsVisibility", state.financialsVisibility);

    if (directUpload) {
        // Production: send the files straight to storage first (the server
        // only accepts small requests), then send the listing with their addresses.
        try {
          const uploadImage = (file: File) =>
            upload(`listings/${crypto.randomUUID()}${imageExtension(file)}`, file, {
              access: "public",
              handleUploadUrl: "/api/uploads/images",
            }).then((blob) => blob.url);
          const [mainImageUrl, galleryImageUrls, documents] = await Promise.all([
            state.mainImage ? uploadImage(state.mainImage) : Promise.resolve(null),
            Promise.all(state.galleryImages.map(uploadImage)),
            Promise.all(
              state.verificationDocuments.map(async (file) => {
                const key = `verification/${crypto.randomUUID()}.${verificationExtension(file.name)}`;
                await upload(key, file, { access: "private", handleUploadUrl: "/api/uploads/documents" });
                return { key, name: file.name };
              })
            ),
          ]);
          formData.set("directUpload", "true");
          if (mainImageUrl) formData.set("mainImageUrl", mainImageUrl);
          galleryImageUrls.forEach((url) => formData.append("galleryImageUrls", url));
          formData.set("uploadedDocuments", JSON.stringify(documents));
        } catch {
          return "העלאת הקבצים נכשלה. בדקו את החיבור ונסו שוב.";
        }
      } else {
        state.verificationDocuments.forEach((file) => formData.append("verificationDocuments", file));
        if (state.mainImage) formData.set("mainImage", state.mainImage);
        state.galleryImages.forEach((file) => formData.append("galleryImages", file));
      }

    return formData;
  }

  if (showCheckout) {
    const category = categoryGroups.flatMap((g) => g.categories.map((c) => ({ ...c, slug: g.slug }))).find((c) => c.id === state.categoryId);
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <WizardCheckout
          choice={checkoutChoice}
          onChoiceChange={setCheckoutChoice}
          onBackToDetails={() => setShowCheckout(false)}
          startCheckout={checkout}
          fastFull={fastFull}
          preview={
            <WizardListingPreview
              title={state.title}
              type={state.type}
              price={state.priceHidden || !state.price ? null : Number(state.price)}
              category={{ name: category?.name ?? "", slug: category?.slug ?? "" }}
              city={{ name: cities.find((c) => c.id === state.cityId)?.name ?? "" }}
              financials={{ revenueRange: state.revenueRange || null }}
              mainImage={state.mainImage}
            />
          }
        />
      </div>
    );
  }

  if (showAuth) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <StepIndicator current={steps.length - 1} total={steps.length} />
        <PublishAuthStep
          defaults={{ fullName: state.contactName, email: state.contactEmail, phone: state.contactPhone }}
          onAuthenticated={() => {
            setSignedIn(true);
            setShowAuth(false);
            continueToPublish();
          }}
        />
        <div className="mt-8">
          <Button variant="ghost" onClick={() => setShowAuth(false)}>
            חזרה לעריכת המודעה
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div ref={formTopRef} className="mx-auto max-w-2xl scroll-mt-16 px-4 py-10">
      <StepIndicator current={stepIndex} total={steps.length} />

      {filesNotRestored &&
        !state.mainImage &&
        state.galleryImages.length === 0 &&
        state.verificationDocuments.length === 0 && (
          <p role="status" className="mb-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
            שמרנו את מה שמילאתם. תמונות ומסמכים לא נשמרים ברענון הדף, אז צריך לצרף אותם שוב.
          </p>
        )}

      <div className="flex min-h-[320px] flex-col gap-10">
        {has("type") && (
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

        {has("category") && (
          <StepShell title="לאיזו קטגוריה שייך העסק?">
            {/* Main field first, then a category in it — same flow as the city */}
            <CategoryPicker
              groups={categoryGroups}
              value={state.categoryId}
              onChange={(categoryId) => update("categoryId", categoryId)}
              placeholder="בחרו תחום ואז קטגוריה"
              fieldName="קטגוריה"
              fieldClassName={fieldBaseClass}
            />
          </StepShell>
        )}

        {has("title") && (
          <StepShell title="איך נקרא לעסק שלך?" hint="כותרת קצרה וברורה מושכת יותר קונים">
            <Input
              value={state.title}
              onChange={(e) => update("title", e.target.value)}
              placeholder='לדוגמה: "פיצריה פעילה במרכז העיר"'
            />
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="businessAgeYears">ותק העסק (שנים)</Label>
                <Input
                  id="businessAgeYears"
                  type="text"
                  inputMode="numeric"
                  value={state.businessAgeYears}
                  onChange={(e) => update("businessAgeYears", digitsWithCommasKeepingCaret(e.target, 3))}
                />
              </div>
              <div>
                <Label htmlFor="employeeCount">מספר עובדים</Label>
                <Input
                  id="employeeCount"
                  type="text"
                  inputMode="numeric"
                  value={state.employeeCount}
                  onChange={(e) => update("employeeCount", digitsWithCommasKeepingCaret(e.target, 3))}
                />
              </div>
            </div>
          </StepShell>
        )}

        {has("location") && (
          <StepShell title="איפה העסק נמצא?">
            <div className="flex flex-col gap-4">
              <div>
                <Label htmlFor="cityId" required>עיר</Label>
                {/* Region first, then a city in it — a whole region isn't accepted here */}
                <LocationPicker
                  id="cityId"
                  cities={cities}
                  value={{ region: "", cityId: state.cityId }}
                  onChange={(next) => update("cityId", next.cityId)}
                  placeholder="בחרו אזור ואז עיר"
                  fieldName="עיר"
                  fieldClassName={fieldBaseClass}
                />
              </div>
              <div>
                <Label htmlFor="address" required>כתובת מדויקת</Label>
                <AddressAutocomplete
                  id="address"
                  value={state.address}
                  onChange={(address) => update("address", address)}
                  cityName={cities.find((c) => c.id === state.cityId)?.name}
                  describedBy="address-help"
                />
                <p id="address-help" className="mt-1 text-xs text-slate-500">
                  {state.addressPrivate ? "הכתובת שלך לא תהיה חשופה לציבור" : "הכתובת תוצג במודעה לכל הגולשים"}
                </p>
                <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 px-4 py-3 has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50">
                  <input
                    type="checkbox"
                    checked={state.addressPrivate}
                    onChange={(e) => update("addressPrivate", e.target.checked)}
                    className="mt-1 h-4 w-4 shrink-0 accent-brand-600"
                  />
                  <span>
                    <span className="block font-semibold text-slate-900">{ADDRESS_PRIVATE_LABEL}</span>
                    <span className="block text-sm text-slate-500">במודעה תופיע רק העיר, והכתובת תישאר אצלנו</span>
                  </span>
                </label>
              </div>
            </div>
          </StepShell>
        )}

        {has("contact") && (
          <StepShell
            title="פרטי יצירת קשר"
            hint="הפרטים לא יוצגו במודעה. קונים יפנו אליך דרך האתר, ואתה תחליט עם מי לשתף אותם."
            note={
              <p className="flex items-center gap-1.5 text-sm text-emerald-700">
                <LockIcon />
                הפרטים שלך מוגנים ולא נחשפים לציבור
              </p>
            }
          >
            <div className="flex flex-col gap-3">
              <ContactInput label="שם מלא" autoComplete="name" {...contactFieldProps("contactName")} />
              <ContactInput
                label="אימייל"
                type="email"
                autoComplete="email"
                dir="ltr"
                {...contactFieldProps("contactEmail")}
              />
              <ContactInput
                label="טלפון"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                dir="ltr"
                placeholder="05X-XXXXXXX"
                {...contactFieldProps("contactPhone")}
              />
            </div>

            {isSignedIn && (
            <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={state.useCustomContact}
                onChange={(e) => setUseCustomContact(e.target.checked)}
                className="h-4 w-4 accent-brand-600"
              />
              להשתמש בפרטי קשר אחרים למודעה הזו
            </label>
            )}
          </StepShell>
        )}

        {has("reason") && (
          <StepShell title="מה סיבת המכירה?" hint="שקיפות בונה אמון עם הקונים">
            <Textarea
              value={state.reasonForSale}
              onChange={(e) => update("reasonForSale", e.target.value)}
              rows={4}
              placeholder="לדוגמה: מעבר דירה, פרישה, מיזוג עסקים..."
            />
          </StepShell>
        )}

        {has("price") && (
          <StepShell title={state.type === "RENT" ? "מה מחיר השכירות החודשי?" : "מה מחיר המכירה?"}>
            <div className="relative">
              <Input
                id="price"
                type="text"
                inputMode="numeric"
                aria-label={state.type === "RENT" ? "מחיר השכירות החודשי" : "מחיר המכירה"}
                value={state.price ? formatNumber(state.price) : ""}
                onChange={(e) => update("price", digitsWithCommasKeepingCaret(e.target))}
                placeholder="0"
                className="ps-10"
                disabled={state.priceHidden}
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-500">₪</span>
            </div>
            <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 px-4 py-3 has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50">
              <input
                type="checkbox"
                checked={state.priceHidden}
                onChange={(e) => update("priceHidden", e.target.checked)}
                className="mt-1 h-4 w-4 shrink-0 accent-brand-600"
              />
              <span>
                <span className="block font-semibold text-slate-900">לא ניתן לחשוף את המחיר</span>
                <span className="block text-sm text-slate-500">במודעה יופיע &quot;מחיר לפי פנייה&quot;, והקונים ישאלו אתכם ישירות</span>
              </span>
            </label>
            {/* The calculator values a business for sale, not a monthly rent */}
            {state.type !== "RENT" && (
              <button
                type="button"
                onClick={() => setCalculatorOpen(true)}
                aria-haspopup="dialog"
                className="mt-3 flex w-full items-center gap-3 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-start transition-colors hover:border-brand-500"
              >
                <span className="text-brand-700">
                  <CalculatorIcon />
                </span>
                <span>
                  <span className="block text-sm text-slate-600">לא בטוחים כמה לבקש?</span>
                  <span className="block font-semibold text-brand-700">חשבו את שווי העסק במחשבון</span>
                </span>
              </button>
            )}
            {/* New tab, so the half-filled wizard isn't lost */}
            {state.type !== "RENT" && (
              <Link href="/guides/business-valuation-for-sale" target="_blank" className="mt-2 inline-block text-sm text-brand-700 underline underline-offset-2 hover:text-brand-800">
                איך קובעים מחיר מבוקש?
              </Link>
            )}
            {calculatorOpen && (
              <CalculatorDialog
                groups={categoryGroups.map((g) => ({ id: g.id, slug: g.slug, name: g.name }))}
                cities={cities}
                comparables={comparables}
                prefill={calculatorPrefill()}
                onApply={applyCalculatorPrice}
                onClose={closeCalculator}
              />
            )}
          </StepShell>
        )}

        {has("description") && (
          <StepShell title="ספרו על העסק במילים שלכם">
            <DescriptionMeter text={state.description} />
            <Textarea
              value={state.description}
              onChange={(e) => update("description", e.target.value)}
              rows={9}
              placeholder={[
                "תארו את העסק, מה מיוחד בו, מה כלול בעסקה...",
                "",
                "למשל:",
                "• קהל קונים נאמן ורחב מאוד",
                "• העסק מגיע גם עם מחסן צמוד בגודל 25 מ\"ר",
                "• העסק מגיע גם עם אתר מובנה",
                "• חוזה שכירות ארוך בתנאים טובים",
                "• כל הציוד כלול במחיר",
              ].join("\n")}
              aria-describedby="description-help"
            />
            <p id="description-help" className="mt-1 text-xs text-slate-500">{ADDRESS_PRIVACY_HINT}</p>
            {/* New tab, so the wizard stays as it is */}
            <Link href="/guides/advertise-business-for-sale" target="_blank" className="mt-2 inline-block text-sm font-semibold text-brand-700 underline-offset-2 hover:underline">
              איך לכתוב מודעה שעובדת
            </Link>
          </StepShell>
        )}

        {has("images") && (
          <StepShell
            title="הוסיפו תמונות"
            hint="עסקים עם תמונות איכותיות מקבלים הרבה יותר פניות"
            note={<p className="text-sm font-medium text-brand-700">רצוי מינימום 3 תמונות</p>}
          >
            <div className="flex flex-col gap-6">
              <div>
                <Label>תמונה ראשית</Label>
                {state.mainImage ? (
                  <ImagePreviewTile
                    file={state.mainImage}
                    onRemove={() => update("mainImage", null)}
                    className="aspect-[4/3] w-full sm:w-72"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-4 sm:flex-row">
                    <AddImageTile
                      label="הוספת תמונה ראשית"
                      onFiles={(files) => update("mainImage", files[0])}
                      className="aspect-[4/3] w-full sm:w-72"
                    />
                    <MainImageTip />
                  </div>
                )}
              </div>
              <div>
                <Label>גלריית תמונות נוספות</Label>
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {state.galleryImages.map((file, index) => (
                    <ImagePreviewTile
                      key={`${index}-${file.name}`}
                      file={file}
                      onRemove={() =>
                        update("galleryImages", state.galleryImages.filter((_, i) => i !== index))
                      }
                      className="aspect-square"
                    />
                  ))}
                  <AddImageTile
                    label="הוספת תמונות"
                    multiple
                    onFiles={(files) => update("galleryImages", [...state.galleryImages, ...files])}
                    className="aspect-square"
                  />
                </div>
              </div>
            </div>
          </StepShell>
        )}

        {has("financials") && (
          <StepShell
            title="נתונים פיננסיים"
            hint="קונים רציניים בודקים קודם כל את המספרים. מודעות עם נתונים פיננסיים מלאים מעוררות יותר אמון ומקבלות יותר פניות"
            note={<p className="text-sm font-medium text-brand-700">רק טווח המחזור חובה. כל השאר לא חובה</p>}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="revenueRange" required>טווח מחזור שנתי</Label>
                <Select
                  id="revenueRange"
                  value={state.revenueRange}
                  onChange={(e) => update("revenueRange", e.target.value as WizardState["revenueRange"])}
                >
                  <option value="">בחרו טווח</option>
                  {REVENUE_RANGE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </div>
              <AmountField
                id="annualRevenue"
                label="מחזור שנתי מדויק (₪)"
                value={state.annualRevenue}
                onChange={(value) =>
                  // Typing an exact turnover means the seller wants it shown: switch to "מספרים מדויקים",
                  // only as the field fills, so a later switch back to "טווח בלבד" stays put
                  setState((s) => ({
                    ...s,
                    annualRevenue: value,
                    financialsVisibility: !s.annualRevenue && value ? "EXACT" : s.financialsVisibility,
                  }))
                }
              />
              <AmountField
                id="ownerMonthlyProfit"
                label="רווח נקי חודשי לבעלים (₪)"
                help="כמה נשאר לבעלים בחודש אחרי כל ההוצאות"
                value={state.ownerMonthlyProfit}
                onChange={(value) => update("ownerMonthlyProfit", value)}
              />
              <AmountField
                id="monthlyRent"
                label="שכירות חודשית (₪)"
                value={state.monthlyRent}
                onChange={(value) => update("monthlyRent", value)}
              />
              <AmountField
                id="otherMonthlyCosts"
                label="שאר עלויות התפעול החודשיות (₪)"
                help="ללא שכירות"
                value={state.otherMonthlyCosts}
                onChange={(value) => update("otherMonthlyCosts", value)}
              />
              <div>
                <Label htmlFor="trend">מגמת העסק בשנתיים האחרונות</Label>
                <Select
                  id="trend"
                  value={state.trend}
                  onChange={(e) => update("trend", e.target.value as WizardState["trend"])}
                >
                  <option value="">לא צוין</option>
                  {TREND_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <fieldset className="mt-6">
              <legend className="mb-1.5 text-sm font-semibold text-slate-800">איך להציג את הנתונים במודעה?</legend>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {VISIBILITY_OPTIONS.map((option) => {
                  const selected = state.financialsVisibility === option.value;
                  return (
                    <label
                      key={option.value}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 transition-colors focus-within:ring-2 focus-within:ring-brand-100 ${
                        selected ? "border-brand-600 bg-brand-50" : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <input
                        type="radio"
                        name="financialsVisibility"
                        value={option.value}
                        checked={selected}
                        onChange={() => update("financialsVisibility", option.value)}
                        className="mt-1 h-4 w-4 accent-brand-600"
                      />
                      <span>
                        <span className="block font-semibold text-slate-900">{option.label}</span>
                        <span className="mt-0.5 block text-sm text-slate-500">
                          {option.value === "RANGE"
                            ? "במודעה יופיע רק טווח המחזור"
                            : "במודעה יופיעו כל המספרים שמילאתם"}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <VerificationUpload
              files={state.verificationDocuments}
              onChange={(files) => update("verificationDocuments", files)}
            />
          </StepShell>
        )}

        {has("partner") && (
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

      {isLastStep && (
        <p className="mt-6 text-sm text-slate-600">
          בלחיצה על &quot;{PAYMENTS_ENABLED ? "המשך לבחירת מסלול" : "פרסום העסק"}&quot; אתם מאשרים שהפרטים במודעה נכונים ושאתם מוסמכים להציע את העסק, בהתאם ל
          <Link href="/terms" target="_blank" className="font-semibold text-brand-700 underline underline-offset-2">תקנון</Link>
          {" "}ול
          <Link href="/privacy" target="_blank" className="font-semibold text-brand-700 underline underline-offset-2">מדיניות הפרטיות</Link>.
        </p>
      )}

      <ErrorText>{submitError}</ErrorText>
      <div className="mt-8 flex items-center justify-between">
        <Button variant="ghost" onClick={goBack} disabled={stepIndex === 0 || submitting}>
          חזרה
        </Button>
        <Button onClick={goNext} disabled={!canGoNext() || submitting}>
          {submitting ? "שולח..." : !isLastStep ? "הבא" : PAYMENTS_ENABLED ? "המשך לבחירת מסלול" : "פרסום העסק"}
        </Button>
      </div>
    </div>
  );
}

function StepShell({
  title,
  hint,
  note,
  children,
}: {
  title: string;
  hint?: string;
  note?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h2 className="text-xl font-bold text-slate-900">{title}</h2>
      {hint && <p className="mt-1 text-sm text-slate-500">{hint}</p>}
      {note && <div className="mt-2">{note}</div>}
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

function ContactInput({
  id,
  label,
  value,
  locked,
  error,
  onChange,
  onBlur,
  ...inputProps
}: {
  id: string;
  label: string;
  value: string;
  locked: boolean;
  error: string | null;
  onChange: (value: string) => void;
  onBlur: () => void;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "id" | "value" | "onChange" | "onBlur">) {
  return (
    <div>
      <div
        className={`rounded-xl border bg-slate-50 px-4 py-3 transition-colors ${
          locked
            ? "border-transparent"
            : error
              ? "border-red-300"
              : "border-slate-200 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100"
        }`}
      >
        <label htmlFor={id} className="block text-xs text-slate-500">
          {label}
          <span className="text-red-500"> *</span>
        </label>
        <input
          {...inputProps}
          id={id}
          value={value}
          readOnly={locked}
          aria-invalid={!!error}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          className="w-full bg-transparent text-right font-medium text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:outline-none read-only:cursor-default"
        />
      </div>
      <ErrorText>{error}</ErrorText>
    </div>
  );
}

function AddImageTile({
  label,
  multiple,
  onFiles,
  className,
}: {
  label: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  className?: string;
}) {
  return (
    <label
      className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-2 text-center text-slate-500 transition-colors hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100 ${className ?? ""}`}
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-600 text-white">
        <PlusIcon />
      </span>
      <span className="text-sm font-medium">{label}</span>
      <input
        type="file"
        accept="image/*"
        multiple={multiple}
        className="sr-only"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          // Reset so picking the same file again (e.g. after removing it) still fires onChange
          e.target.value = "";
          if (files.length > 0) onFiles(files);
        }}
      />
    </label>
  );
}

function ImagePreviewTile({
  file,
  onRemove,
  className,
}: {
  file: File;
  onRemove: () => void;
  className?: string;
}) {
  // Object URL lives exactly as long as the <img> is mounted (React 19 ref cleanup)
  const previewRef = useCallback(
    (img: HTMLImageElement | null) => {
      if (!img) return;
      const url = URL.createObjectURL(file);
      img.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [file]
  );

  return (
    <div className={`relative overflow-hidden rounded-xl bg-slate-100 ${className ?? ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview, nothing for next/image to optimize */}
      <img ref={previewRef} alt={file.name} className="h-full w-full object-cover" />
      <button
        type="button"
        onClick={onRemove}
        aria-label="הסרת התמונה"
        className="absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow transition-colors hover:bg-white hover:text-red-600"
      >
        <XIcon />
      </button>
    </div>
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

function formatFileSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))}KB` : `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

function VerificationUpload({ files, onChange }: { files: File[]; onChange: (files: File[]) => void }) {
  const [errors, setErrors] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const isFull = files.length >= MAX_VERIFICATION_FILES;

  function addFiles(incoming: File[]) {
    const problems: string[] = [];
    const accepted: File[] = [];
    for (const file of incoming) {
      const error = verificationFileError(file);
      if (error) problems.push(error);
      else if (![...files, ...accepted].some((f) => f.name === file.name && f.size === file.size)) accepted.push(file);
    }
    const room = MAX_VERIFICATION_FILES - files.length;
    if (accepted.length > room) {
      problems.push(`ניתן לצרף עד ${MAX_VERIFICATION_FILES} קבצים`);
      accepted.splice(room);
    }
    setErrors(problems);
    if (accepted.length) onChange([...files, ...accepted]);
  }

  return (
    <div className="mt-8 rounded-2xl border-2 border-slate-200 p-5">
      <h3 className="flex flex-wrap items-center gap-2 text-base font-bold text-slate-900">
        קבלו תג
        <VerifiedBadge />
      </h3>
      <p className="mt-1 text-sm leading-relaxed text-slate-600">
        צרפו דוחות מע״מ, דוח רווח והפסד חתום על ידי רו״ח או דוח שנתי. נבדוק את המסמכים ונוסיף למודעה תג אימות. המסמכים נשמרים באחסון פרטי, רק אתם וצוות Ownit יכולים לפתוח אותם, והם לא מתפרסמים ולא מועברים לקונים.
      </p>

      <label
        onDragOver={(e) => {
          e.preventDefault();
          if (!isFull) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!isFull) addFiles(Array.from(e.dataTransfer.files));
        }}
        className={`mt-4 flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed p-6 text-center transition-colors focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100 ${
          isFull
            ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400"
            : dragging
              ? "cursor-pointer border-brand-500 bg-brand-50 text-brand-700"
              : "cursor-pointer border-slate-300 bg-slate-50 text-slate-500 hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700"
        }`}
      >
        <span className="text-sm font-medium">
          {isFull ? `צירפתם ${MAX_VERIFICATION_FILES} קבצים — המקסימום` : "גררו קבצים לכאן או לחצו לבחירה"}
        </span>
        <span className="text-xs">PDF, JPG או PNG · עד 10MB לקובץ · עד {MAX_VERIFICATION_FILES} קבצים</span>
        <input
          type="file"
          accept={VERIFICATION_ACCEPT}
          multiple
          disabled={isFull}
          className="sr-only"
          onChange={(e) => {
            const picked = Array.from(e.target.files ?? []);
            // Reset so picking the same file again (e.g. after removing it) still fires onChange
            e.target.value = "";
            if (picked.length) addFiles(picked);
          }}
        />
      </label>

      {errors.map((error) => (
        <ErrorText key={error}>{error}</ErrorText>
      ))}

      {files.length > 0 && (
        <ul className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200">
          {files.map((file, index) => (
            <li key={`${index}-${file.name}`} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <span className="min-w-0 truncate text-sm text-slate-800" dir="auto">
                {file.name}
              </span>
              <span className="flex shrink-0 items-center gap-3">
                <span className="text-xs text-slate-500" dir="ltr">
                  {formatFileSize(file.size)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setErrors([]);
                    onChange(files.filter((_, i) => i !== index));
                  }}
                  aria-label={`הסרת ${file.name}`}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600"
                >
                  <XIcon />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function PlusIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" className="h-5 w-5">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" className="h-4 w-4">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 shrink-0"
    >
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}
