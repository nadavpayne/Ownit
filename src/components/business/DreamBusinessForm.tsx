"use client";

import { useEffect, useState, useTransition } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { saveSearch } from "@/actions/savedSearches";
import { trackMetaEvent } from "@/lib/metaPixel";
import { Select, Label } from "@/components/ui/Field";
import { MultiSelect } from "@/components/ui/MultiSelect";
import { toDreamSearches, type DreamChoice, type DreamSearch } from "@/lib/dreamSearchCombos";
import { Button } from "@/components/ui/Button";
import { BUSINESS_TYPE_LABELS } from "@/lib/validations/business";
import { PRICE_RANGES } from "@/lib/priceRanges";

/** sessionStorage key for a search waiting for sign-in; the quiz result fills it too. */
export const DRAFT_KEY = "dreamBusinessDraft";

type CategoryGroup = {
  id: string;
  name: string;
};

type DreamBusinessValues = DreamChoice;

const EMPTY_VALUES: DreamBusinessValues = { cityId: "", groupIds: [], types: [], priceRanges: [] };

/** A stored draft as the form values; the quiz and drafts from before multi-select hold one value per field. */
function draftToValues(draft: Record<string, unknown>): DreamBusinessValues {
  const list = (many: unknown, one: unknown) => (Array.isArray(many) ? many.map(String) : one ? [String(one)] : []);
  return {
    cityId: String(draft.cityId ?? ""),
    groupIds: list(draft.groupIds, draft.groupId),
    types: list(draft.types, draft.type),
    priceRanges: list(draft.priceRanges, draft.priceRange),
  };
}

/** Saves one search per picked field × deal type (lib/dreamSearchCombos); true when all saved. */
async function saveDreamSearches(values: DreamBusinessValues) {
  for (const search of toDreamSearches(values)) {
    const result = await saveSearch(valuesToFormData(search));
    if (!result.success) return false;
  }
  trackMetaEvent("Subscribe");
  return true;
}

function valuesToFormData(values: DreamSearch) {
  const formData = new FormData();
  if (values.cityId) formData.set("cityId", values.cityId);
  if (values.groupId) formData.set("groupId", values.groupId);
  if (values.type) formData.set("type", values.type);
  if (values.priceRange) formData.set("priceRange", values.priceRange);
  return formData;
}

export function DreamBusinessForm({
  cities,
  categoryGroups,
}: {
  cities: { id: string; name: string }[];
  categoryGroups: CategoryGroup[];
}) {
  const { status } = useSession();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [values, setValues] = useState<DreamBusinessValues>(EMPTY_VALUES);

  useEffect(() => {
    if (status !== "authenticated") return;
    const draft = sessionStorage.getItem(DRAFT_KEY);
    if (!draft) return;
    sessionStorage.removeItem(DRAFT_KEY);
    const draftValues = draftToValues(JSON.parse(draft));
    startTransition(async () => {
      if (await saveDreamSearches(draftValues)) setSaved(true);
    });
  }, [status]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (status !== "authenticated") {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(values));
      router.push(`/register?callbackUrl=${encodeURIComponent("/dream-business")}`);
      return;
    }

    startTransition(async () => {
      if (await saveDreamSearches(values)) setSaved(true);
    });
  }

  if (saved) {
    return (
      <div className="rounded-2xl border border-brand-200 bg-brand-50 p-6 text-center">
        <p className="font-semibold text-brand-700">✓ שמרנו את עסק החלומות שלך</p>
        <p className="mt-1 text-sm text-brand-600">
          נשלח לך מייל ברגע שיתפרסם עסק שעונה על הפרטים שהזנת
        </p>
        <button
          onClick={() => {
            setSaved(false);
            setValues(EMPTY_VALUES);
          }}
          className="mt-4 text-sm font-medium text-brand-600 hover:underline"
        >
          הוספת עוד עסק חלומות
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 p-6 sm:grid-cols-2"
    >
      <div>
        <Label htmlFor="cityId">עיר</Label>
        <Select
          id="cityId"
          value={values.cityId}
          onChange={(e) => setValues((v) => ({ ...v, cityId: e.target.value }))}
        >
          <option value="">כל הערים</option>
          {cities.map((city) => (
            <option key={city.id} value={city.id}>
              {city.name}
            </option>
          ))}
        </Select>
      </div>

      <div>
        <Label htmlFor="groupId">תחום</Label>
        <MultiSelect
          id="groupId"
          allLabel="כל התחומים"
          options={categoryGroups.map((g) => ({ value: g.id, label: g.name }))}
          values={values.groupIds}
          onChange={(groupIds) => setValues((v) => ({ ...v, groupIds }))}
        />
      </div>

      <div>
        <Label htmlFor="type">סוג עסקה</Label>
        <MultiSelect
          id="type"
          allLabel="הכל"
          options={Object.entries(BUSINESS_TYPE_LABELS).map(([value, label]) => ({ value, label }))}
          values={values.types}
          onChange={(types) => setValues((v) => ({ ...v, types }))}
        />
      </div>

      <div>
        <Label htmlFor="priceRange">טווח מחירים</Label>
        <MultiSelect
          id="priceRange"
          allLabel="כל טווח מחירים"
          options={PRICE_RANGES}
          values={values.priceRanges}
          onChange={(priceRanges) => setValues((v) => ({ ...v, priceRanges }))}
        />
      </div>

      <div className="sm:col-span-2">
        <Button type="submit" loading={isPending} className="w-full sm:w-auto">
          {isPending ? "שומר..." : "עדכנו אותי כשיש התאמה"}
        </Button>
      </div>
    </form>
  );
}
