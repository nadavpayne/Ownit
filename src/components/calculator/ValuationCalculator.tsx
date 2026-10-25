"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Input, Label, Select, fieldBaseClass } from "@/components/ui/Field";
import { LocationPicker } from "@/components/ui/LocationPicker";
import { Button } from "@/components/ui/Button";
import { formatNumber, formatPrice } from "@/lib/format";
import { MAX_AMOUNT_DIGITS, TREND_OPTIONS, type TrendValue } from "@/lib/financials";
import { digitsWithCommasKeepingCaret } from "@/lib/numberInput";
import {
  AGE_OPTIONS,
  DOCS_OPTIONS,
  OWNER_OPTIONS,
  estimateBusinessValue,
  suggestedPrice,
  type AgeValue,
  type DocsValue,
  type OwnerValue,
  type ValuationResult,
} from "@/lib/valuation";
import type { GroupComparables } from "@/lib/valuationQueries";
import { CalculatorIcon } from "@/components/calculator/CalculatorIcon";
import { browsePath } from "@/lib/seo/slugs";

type Group = { id: string; slug: string; name: string };

const CONFIDENCE = {
  high: { label: "גבוהה", bars: 3 },
  medium: { label: "בינונית", bars: 2 },
  low: { label: "נמוכה", bars: 1 },
} as const;

/** Values the add-business wizard already has, to start the embedded calculator from. */
export type CalculatorPrefill = {
  groupId?: string;
  cityId?: string;
  revenue?: string;
  monthlyProfit?: string;
  age?: AgeValue;
  trend?: TrendValue;
};

/** What "השתמש במחיר הזה" hands back: the chosen price and the figures behind it. */
export type CalculatorApplied = {
  price: number;
  revenue: string;
  monthlyProfit: string;
  notProfitable: boolean;
  trend: TrendValue | "";
};

export function ValuationCalculator({
  groups,
  cities,
  comparables,
  embedded,
}: {
  groups: Group[];
  cities: { id: string; name: string }[];
  comparables: Record<string, GroupComparables>;
  /**
   * Inside the add-business wizard (CalculatorDialog): starts from the wizard's
   * data and ends with "השתמש במחיר הזה" instead of a link that leaves the page.
   */
  embedded?: { prefill: CalculatorPrefill; onApply: (applied: CalculatorApplied) => void };
}) {
  const prefill = embedded?.prefill;
  // The standalone page keeps its plain ids (the reel recorders use them); inside the
  // wizard they're prefixed so they can't clash with the wizard's own fields
  const idPrefix = embedded ? "calc-" : "";

  const [groupId, setGroupId] = useState(prefill?.groupId ?? "");
  const [cityId, setCityId] = useState(prefill?.cityId ?? "");
  const [revenue, setRevenue] = useState(prefill?.revenue ?? "");
  const [monthlyProfit, setMonthlyProfit] = useState(prefill?.monthlyProfit ?? "");
  const [notProfitable, setNotProfitable] = useState(false);
  const [showDetails, setShowDetails] = useState(!!(prefill?.age || prefill?.trend));
  const [age, setAge] = useState<AgeValue | "">(prefill?.age ?? "");
  const [trend, setTrend] = useState<TrendValue | "">(prefill?.trend ?? "");
  const [owner, setOwner] = useState<OwnerValue | "">("");
  const [docs, setDocs] = useState<DocsValue | "">("");
  const [inventory, setInventory] = useState("");

  const group = groups.find((g) => g.id === groupId);
  const city = cities.find((c) => c.id === cityId)?.name ?? "";
  const revenueAmount = Number(revenue) || 0;
  const profitAmount = notProfitable ? 0 : Number(monthlyProfit) || 0;
  const profitError =
    revenueAmount > 0 && profitAmount * 12 > revenueAmount
      ? "הרווח השנתי (רווח חודשי × 12) גבוה מהמחזור השנתי — כדאי לבדוק את המספרים"
      : null;

  const result =
    group && revenueAmount > 0 && !profitError
      ? estimateBusinessValue({
          groupSlug: group.slug,
          city: city || undefined,
          annualRevenue: revenueAmount,
          monthlyProfit: profitAmount || undefined,
          notProfitable,
          age: age || undefined,
          trend: trend || undefined,
          owner: owner || undefined,
          docs: docs || undefined,
          inventory: Number(inventory) || undefined,
        })
      : null;

  const comps = groupId ? comparables[groupId] : undefined;

  // Asking price to apply: the middle of the range until the user edits it. An edit
  // belongs to the range it was made on, so a new estimate starts from its own middle.
  const rangeKey = result ? `${result.low}-${result.high}` : "";
  const [priceEdit, setPriceEdit] = useState<{ rangeKey: string; value: string } | null>(null);
  const askingPrice =
    priceEdit?.rangeKey === rangeKey ? priceEdit.value : result ? String(suggestedPrice(result)) : "";

  // On mobile the result panel sits below the form, so a floating summary bar shows
  // the estimate while typing — hidden once the panel itself is on screen.
  const resultRef = useRef<HTMLElement>(null);
  const [resultInView, setResultInView] = useState(false);
  useEffect(() => {
    const el = resultRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setResultInView(entry.isIntersecting), {
      threshold: 0.15,
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div className={embedded ? "px-4 pb-6 pt-4 sm:px-6" : "mx-auto max-w-6xl px-4 py-10"}>
      <div className={`grid grid-cols-1 lg:grid-cols-5 ${embedded ? "gap-6" : "gap-8"}`}>
        <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-3">
          <h2 className="text-lg font-bold text-slate-900">פרטי העסק</h2>
          <p className="mt-1 text-sm text-slate-500">ההערכה מתעדכנת תוך כדי הקלדה</p>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor={`${idPrefix}groupId`} required>
                תחום העסק
              </Label>
              <Select id={`${idPrefix}groupId`} value={groupId} onChange={(e) => setGroupId(e.target.value)}>
                <option value="">בחרו תחום</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <Label htmlFor={`${idPrefix}city`}>עיר</Label>
              <LocationPicker
                id={`${idPrefix}city`}
                cities={cities}
                value={{ region: "", cityId }}
                onChange={(next) => setCityId(next.cityId)}
                placeholder="בחרו עיר"
                clearLabel="ללא עיר"
                fieldName="עיר"
                fieldClassName={fieldBaseClass}
                placeholderClassName=""
              />
            </div>

            <MoneyField
              id={`${idPrefix}annualRevenue`}
              label="מחזור שנתי"
              required
              help="סך ההכנסות בשנה, לפני הוצאות"
              value={revenue}
              onChange={setRevenue}
            />

            <div>
              <MoneyField
                id={`${idPrefix}monthlyProfit`}
                label="רווח חודשי לבעלים"
                help="כמה נשאר לבעלים בחודש, כולל המשכורת שהוא מושך לעצמו"
                value={notProfitable ? "" : monthlyProfit}
                onChange={setMonthlyProfit}
                disabled={notProfitable}
                error={profitError}
              />
              <label className="mt-2 flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={notProfitable}
                  onChange={(e) => setNotProfitable(e.target.checked)}
                  className="h-4 w-4 accent-brand-600"
                />
                העסק לא רווחי כרגע
              </label>
            </div>
          </div>

          <div className="mt-6 border-t border-slate-200 pt-5">
            <button
              type="button"
              onClick={() => setShowDetails((v) => !v)}
              aria-expanded={showDetails}
              className="flex w-full items-center justify-between text-start"
            >
              <span>
                <span className="block font-semibold text-slate-900">רוצים הערכה מדויקת יותר?</span>
                <span className="block text-sm text-slate-500">עוד 5 שאלות קצרות, לא חובה</span>
              </span>
              <ChevronIcon open={showDetails} />
            </button>

            {showDetails && (
              <div className="mt-5 flex flex-col gap-5">
                <ChoiceGroup label="ותק העסק" options={AGE_OPTIONS} value={age} onChange={setAge} />
                <ChoiceGroup
                  label="מגמה בשנתיים האחרונות"
                  options={TREND_OPTIONS}
                  value={trend}
                  onChange={setTrend}
                />
                <ChoiceGroup label="כמה העסק תלוי בך?" options={OWNER_OPTIONS} value={owner} onChange={setOwner} />
                <ChoiceGroup label="דוחות כספיים" options={DOCS_OPTIONS} value={docs} onChange={setDocs} />
                <div className="sm:w-1/2">
                  <MoneyField
                    id={`${idPrefix}inventory`}
                    label="שווי מלאי"
                    help="מלאי שנמכר בנוסף למחיר העסק (לא חובה)"
                    value={inventory}
                    onChange={setInventory}
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        <aside className={`flex h-fit flex-col gap-4 lg:sticky lg:col-span-2 ${embedded ? "lg:top-0" : "lg:top-24"}`}>
          <section
            ref={resultRef}
            id={`${idPrefix}valuation-result`}
            className={`rounded-2xl bg-slate-50 p-6 ${embedded ? "scroll-mt-4" : "scroll-mt-24"}`}
          >
            <div className="flex items-center gap-2 text-navy-900">
              <CalculatorIcon />
              <h2 className="text-lg font-bold">הערכת שווי</h2>
            </div>

            {result && group ? (
              <EstimateDetails
                result={result}
                groupName={group.name}
                revenue={revenueAmount}
                cta={
                  embedded ? (
                    <ApplyPrice
                      id={`${idPrefix}askingPrice`}
                      value={askingPrice}
                      onChange={(value) => setPriceEdit({ rangeKey, value })}
                      onApply={() =>
                        embedded.onApply({
                          price: Number(askingPrice),
                          revenue,
                          monthlyProfit: notProfitable ? "" : monthlyProfit,
                          notProfitable,
                          trend,
                        })
                      }
                    />
                  ) : (
                    <Link href="/add-business" className="mt-5 block">
                      <Button className="w-full">פרסום העסק למכירה</Button>
                    </Link>
                  )
                }
              />
            ) : (
              <p className="mt-4 text-sm leading-relaxed text-slate-500">
                בחרו תחום והזינו מחזור שנתי כדי לקבל הערכה. הוספת הרווח החודשי לבעלים תהפוך אותה למדויקת הרבה יותר.
              </p>
            )}

            <p className="mt-5 text-xs leading-relaxed text-slate-500">
              הערכה ראשונית בלבד, המבוססת על מכפילים מקובלים לעסקים קטנים בכל ענף. אינה מהווה שומה או ייעוץ מקצועי.
            </p>
          </section>

          {group && (
            <ComparablesCard
              groupSlug={group.slug}
              groupName={group.name}
              comps={comps}
              // Inside the wizard a listing opens in a new tab, so the draft stays put
              newTab={!!embedded}
            />
          )}
        </aside>
      </div>

      {result &&
        !resultInView &&
        (embedded ? (
          // A hash link would add a history entry (and the dialog's back button
          // handling with it), so inside the wizard it scrolls without one
          <button
            type="button"
            onClick={() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
            className="sticky bottom-4 z-10 mt-6 flex w-full items-center justify-between gap-3 rounded-2xl bg-navy-900 px-5 py-3 text-start text-white shadow-xl lg:hidden"
          >
            <ResultBarContent result={result} />
          </button>
        ) : (
          <a
            href="#valuation-result"
            className="fixed inset-x-4 bottom-4 z-30 flex items-center justify-between gap-3 rounded-2xl bg-navy-900 px-5 py-3 text-white shadow-xl lg:hidden"
          >
            <ResultBarContent result={result} />
          </a>
        ))}
    </div>
  );
}

function ResultBarContent({ result }: { result: ValuationResult }) {
  return (
    <>
      <span>
        <span className="block text-xs text-white/70">הערכת שווי</span>
        <span className="block font-bold">
          {formatPrice(result.low)} – {formatPrice(result.high)}
        </span>
      </span>
      <span className="text-sm font-semibold text-brand-200">לפירוט ←</span>
    </>
  );
}

/** Embedded calculator only: the asking price to put in the listing, editable before applying. */
function ApplyPrice({
  id,
  value,
  onChange,
  onApply,
}: {
  id: string;
  value: string;
  onChange: (digits: string) => void;
  onApply: () => void;
}) {
  return (
    <div className="mt-5 rounded-xl border border-brand-200 bg-white p-4">
      <MoneyField
        id={id}
        label="מחיר מבוקש למודעה"
        help="ברירת המחדל היא אמצע הטווח. אפשר לשנות לפני שמשתמשים בו."
        value={value}
        onChange={onChange}
      />
      <Button className="mt-3 w-full" onClick={onApply} disabled={!(Number(value) > 0)}>
        השתמש במחיר הזה
      </Button>
    </div>
  );
}

function EstimateDetails({
  result,
  groupName,
  revenue,
  cta,
}: {
  result: ValuationResult;
  groupName: string;
  revenue: number;
  cta: React.ReactNode;
}) {
  const confidence = CONFIDENCE[result.confidence];

  return (
    <>
      <div className="mt-5">
        <p className="text-sm font-semibold text-slate-600">הערכה גבוהה</p>
        <p className="mt-1 text-3xl font-extrabold text-slate-900">{formatPrice(result.high)}</p>
      </div>
      <hr className="my-4 border-slate-300" />
      <div>
        <p className="text-sm font-semibold text-slate-600">הערכה נמוכה</p>
        <p className="mt-1 text-3xl font-extrabold text-slate-900">{formatPrice(result.low)}</p>
      </div>
      {result.inventory > 0 && (
        <p className="mt-3 text-sm text-slate-600">
          + מלאי בשווי <span className="font-semibold">{formatPrice(result.inventory)}</span>
        </p>
      )}

      <div className="mt-5 flex items-center gap-2 text-sm text-slate-600">
        <span>רמת דיוק:</span>
        <span className="flex items-end gap-0.5" aria-hidden="true">
          {[1, 2, 3].map((bar) => (
            <span
              key={bar}
              className={`w-1.5 rounded-sm ${bar <= confidence.bars ? "bg-brand-600" : "bg-slate-300"}`}
              style={{ height: `${6 + bar * 4}px` }}
            />
          ))}
        </span>
        <span className="font-semibold text-slate-900">{confidence.label}</span>
      </div>

      <details className="mt-4 rounded-xl bg-white p-4 text-sm text-slate-700">
        <summary className="cursor-pointer font-semibold text-slate-900">איך חישבנו?</summary>
        <ul className="mt-3 flex flex-col gap-2">
          {result.method === "earnings" && result.annualProfit != null && result.earningsMultiple && (
            <>
              <li>
                רווח שנתי לבעלים {formatPrice(result.annualProfit)} × מכפיל{" "}
                {formatRange(result.earningsMultiple)}
              </li>
              <li>
                נבדק מול המחזור: {formatPrice(revenue)} × {formatRange(result.revenueMultiple)}
              </li>
              <li className="text-slate-500">השקלול: 75% לפי הרווח, 25% לפי המחזור</li>
            </>
          )}
          {result.method === "revenue" && (
            <li>
              לפי מחזור בלבד: {formatPrice(revenue)} × {formatRange(result.revenueMultiple)}
            </li>
          )}
          {result.method === "loss" && (
            <li>העסק לא רווחי, ולכן ההערכה נשענת על המחזור והנכסים בלבד</li>
          )}
        </ul>

        {result.factors.length > 0 && (
          <>
            <p className="mt-4 font-semibold text-slate-900">התאמות לפרופיל העסק</p>
            <ul className="mt-2 flex flex-col gap-1.5">
              {result.factors.map((f) => (
                <li key={f.label} className="flex items-center justify-between gap-3">
                  <span>{f.label}</span>
                  <span dir="ltr" className={`font-semibold ${f.pct > 0 ? "text-emerald-600" : "text-red-600"}`}>
                    {f.pct > 0 ? "+" : "−"}
                    {Math.round(Math.abs(f.pct) * 100)}%
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}

        <p className="mt-4 text-xs text-slate-500">המכפילים מבוססים על המקובל לעסקים קטנים בענף {groupName}.</p>
      </details>

      {result.tips.length > 0 && (
        <div className="mt-4">
          <p className="text-sm font-semibold text-slate-900">איך להעלות את השווי</p>
          <ul className="mt-2 flex flex-col gap-2 text-sm text-slate-600">
            {result.tips.map((tip) => (
              <li key={tip} className="flex gap-2">
                <span className="mt-0.5 text-brand-600" aria-hidden="true">
                  ●
                </span>
                {tip}
              </li>
            ))}
          </ul>
        </div>
      )}

      {cta}
    </>
  );
}

function ComparablesCard({
  groupSlug,
  groupName,
  comps,
  newTab,
}: {
  groupSlug: string;
  groupName: string;
  comps: GroupComparables | undefined;
  newTab: boolean;
}) {
  const linkTarget = newTab ? { target: "_blank", rel: "noopener" } : {};
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <p className="font-semibold text-slate-900">עסקים בתחום {groupName} שמוצעים כרגע באתר</p>
      {comps ? (
        <>
          <p className="mt-1 text-sm text-slate-500">
            {comps.count === 1 ? "עסק אחד" : `${comps.count} עסקים`} · מחיר מבוקש{" "}
            {comps.count === 1 ? formatPrice(comps.medianPrice) : `חציוני ${formatPrice(comps.medianPrice)}`}
          </p>
          <ul className="mt-3 divide-y divide-slate-100">
            {comps.samples.map((c) => (
              <li key={c.id}>
                <Link
                  href={c.href}
                  {...linkTarget}
                  className="flex items-center justify-between gap-3 py-2.5 hover:text-brand-700"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-slate-900">{c.title}</span>
                    <span className="block text-xs text-slate-500">{c.city}</span>
                  </span>
                  <span className="shrink-0 text-sm font-bold text-brand-700">{formatPrice(c.price)}</span>
                </Link>
              </li>
            ))}
          </ul>
          {comps.count > comps.samples.length && (
            <Link href={browsePath({ category: groupSlug })} {...linkTarget} className="mt-2 inline-block text-sm font-semibold text-brand-700 hover:underline">
              לכל העסקים בתחום
            </Link>
          )}
        </>
      ) : (
        <p className="mt-1 text-sm text-slate-500">אין כרגע עסקים פעילים בתחום הזה באתר.</p>
      )}
    </section>
  );
}

function MoneyField({
  id,
  label,
  help,
  value,
  onChange,
  required,
  disabled,
  error,
}: {
  id: string;
  label: string;
  help?: string;
  value: string;
  onChange: (digits: string) => void;
  required?: boolean;
  disabled?: boolean;
  error?: string | null;
}) {
  return (
    <div>
      <Label htmlFor={id} required={required}>
        {label}
      </Label>
      <div className="relative">
        <Input
          id={id}
          type="text"
          inputMode="numeric"
          placeholder="0"
          value={value ? formatNumber(value) : ""}
          onChange={(e) => onChange(digitsWithCommasKeepingCaret(e.target, MAX_AMOUNT_DIGITS))}
          disabled={disabled}
          aria-invalid={!!error}
          aria-describedby={help || error ? `${id}-help` : undefined}
          className={`ps-10 disabled:bg-slate-100 disabled:text-slate-400 ${error ? "border-red-300" : ""}`}
        />
        <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-500">₪</span>
      </div>
      {error ? (
        <p id={`${id}-help`} className="mt-1 text-xs text-red-600">
          {error}
        </p>
      ) : (
        help && (
          <p id={`${id}-help`} className="mt-1 text-xs text-slate-500">
            {help}
          </p>
        )
      )}
    </div>
  );
}

function ChoiceGroup<V extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: V; label: string }[];
  value: V | "";
  onChange: (value: V | "") => void;
}) {
  return (
    <div>
      <p className="mb-2 text-sm font-semibold text-slate-800">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const selected = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              // Clicking the selected option again clears it
              onClick={() => onChange(selected ? "" : option.value)}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                selected
                  ? "border-brand-600 bg-brand-50 text-brand-700"
                  : "border-slate-300 text-slate-700 hover:border-slate-400"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function formatMultiple(n: number): string {
  return n.toFixed(n < 1 ? 2 : 1);
}

function formatRange([low, high]: readonly [number, number]): string {
  return `${formatMultiple(low)}–${formatMultiple(high)}`;
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`h-5 w-5 shrink-0 text-slate-500 transition-transform ${open ? "rotate-180" : ""}`}
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}
