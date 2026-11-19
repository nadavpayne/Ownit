import type { ReactNode } from "react";

const COLORS: Record<string, string> = {
  brand: "bg-brand-50 text-brand-700",
  accent: "bg-amber-50 text-amber-700",
  success: "bg-emerald-50 text-emerald-700",
  slate: "bg-slate-100 text-slate-700",
  danger: "bg-red-50 text-red-700",
};

export function Badge({
  children,
  color = "brand",
}: {
  children: ReactNode;
  color?: keyof typeof COLORS;
}) {
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${COLORS[color]}`}>
      {children}
    </span>
  );
}
