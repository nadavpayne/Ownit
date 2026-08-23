export function formatPrice(value: number | string | { toString(): string }): string {
  const num = Number(value);
  return new Intl.NumberFormat("he-IL", {
    style: "currency",
    currency: "ILS",
    maximumFractionDigits: 0,
  }).format(num);
}
