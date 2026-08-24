"use client";

import { useEffect, useState, useTransition } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { saveSearch } from "@/actions/savedSearches";
import { Select, Label } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { BUSINESS_TYPE_LABELS } from "@/lib/validations/business";
import { PRICE_RANGES } from "@/lib/priceRanges";

const DRAFT_KEY = "dreamBusinessDraft";

type CategoryGroupWithCategories = {
  id: string;
  name: string;
  categories: { id: string; name: string }[];
};

type DreamBusinessValues = {
  cityId: string;
  categoryId: string;
  type: string;
  priceRange: string;
};

function valuesToFormData(values: DreamBusinessValues) {
  const formData = new FormData();
  if (values.cityId) formData.set("cityId", values.cityId);
  if (values.categoryId) formData.set("categoryId", values.categoryId);
  if (values.type) formData.set("type", values.type);
  if (values.priceRange) formData.set("priceRange", values.priceRange);
  return formData;
}

export function DreamBusinessForm({
  cities,
  categoryGroups,
}: {
  cities: { id: string; name: string }[];
  categoryGroups: CategoryGroupWithCategories[];
}) {
  const { status } = useSession();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [values, setValues] = useState<DreamBusinessValues>({
    cityId: "",
    categoryId: "",
    type: "",
    priceRange: "",
  });

  useEffect(() => {
    if (status !== "authenticated") return;
    const draft = sessionStorage.getItem(DRAFT_KEY);
    if (!draft) return;
    sessionStorage.removeItem(DRAFT_KEY);
    const draftValues: DreamBusinessValues = JSON.parse(draft);
    startTransition(async () => {
      const result = await saveSearch(valuesToFormData(draftValues));
      if (result.success) setSaved(true);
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
      const result = await saveSearch(valuesToFormData(values));
      if (result.success) setSaved(true);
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
            setValues({ cityId: "", categoryId: "", type: "", priceRange: "" });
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
        <Label htmlFor="categoryId">תחום</Label>
        <Select
          id="categoryId"
          value={values.categoryId}
          onChange={(e) => setValues((v) => ({ ...v, categoryId: e.target.value }))}
        >
          <option value="">כל התחומים</option>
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
      </div>

      <div>
        <Label htmlFor="type">סוג עסקה</Label>
        <Select
          id="type"
          value={values.type}
          onChange={(e) => setValues((v) => ({ ...v, type: e.target.value }))}
        >
          <option value="">הכל</option>
          {Object.entries(BUSINESS_TYPE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </div>

      <div>
        <Label htmlFor="priceRange">טווח מחירים</Label>
        <Select
          id="priceRange"
          value={values.priceRange}
          onChange={(e) => setValues((v) => ({ ...v, priceRange: e.target.value }))}
        >
          <option value="">כל הטווחים</option>
          {PRICE_RANGES.map((range) => (
            <option key={range.value} value={range.value}>
              {range.label}
            </option>
          ))}
        </Select>
      </div>

      <div className="sm:col-span-2">
        <Button type="submit" disabled={isPending} className="w-full sm:w-auto">
          {isPending ? "שומר..." : "עדכנו אותי כשיש התאמה"}
        </Button>
      </div>
    </form>
  );
}
