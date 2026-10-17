"use client";

import { useId } from "react";

export type Option = { value: string; label: string };

/**
 * A single-choice group shown as pills: real radio inputs, so arrow keys and
 * screen readers work as usual. The first option is the "any" choice (value "").
 */
export function PillGroup({
  legend,
  hint,
  options,
  value,
  onChange,
}: {
  legend: string;
  hint?: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
}) {
  const name = useId();
  const hintId = useId();

  return (
    <fieldset aria-describedby={hint ? hintId : undefined}>
      <legend className="text-base font-bold text-slate-900">{legend}</legend>
      {hint && (
        <p id={hintId} className="mt-0.5 text-xs text-slate-500">
          {hint}
        </p>
      )}
      <div className="mt-2.5 flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option.value} className="relative cursor-pointer">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <span className="inline-flex h-10 items-center rounded-full border border-slate-300 bg-white px-4 text-[15px] text-slate-700 transition-colors peer-checked:border-brand-600 peer-checked:bg-brand-50 peer-checked:font-semibold peer-checked:text-brand-700 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500 peer-focus-visible:ring-offset-1">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
