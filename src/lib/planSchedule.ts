import { MIN_INQUIRIES, type PlanId } from "@/lib/pricing";
import { israelDate } from "@/lib/israelDate";

// What a paid listing is due on a given day of its period (lib/planEmails sends it once a day).

const dayNumber = (date: Date) => Date.parse(`${israelDate(date)}T00:00:00Z`) / 86_400_000;

/** Whole calendar days in Israel from `from` to `to`. */
export const daysBetween = (from: Date, to: Date) => dayNumber(to) - dayNumber(from);

/** Days of the period on which matching buyers get the listing again (everyone gets it on publishing). */
const BUYER_ALERT_DAYS: Record<PlanId, readonly number[]> = { basic: [], featured: [30], fast: [30, 60, 90] };

export const isBuyerAlertDay = (tier: PlanId, start: Date, now: Date) => BUYER_ALERT_DAYS[tier].includes(daysBetween(start, now));

/** Every 30 days from the start. */
export function isReportDay(start: Date, now: Date): boolean {
  const day = daysBetween(start, now);
  return day > 0 && day % 30 === 0;
}

/**
 * When a listing got everything it paid for: its period ended and it has MIN_INQUIRIES forwarded
 * inquiries, whichever came last. Null while it is still owed inquiries.
 */
export function completedAt(planEndsAt: Date, forwardedAt: Date[]): Date | null {
  const fifth = [...forwardedAt].sort((a, b) => a.getTime() - b.getTime())[MIN_INQUIRIES - 1];
  if (!fifth) return null;
  return fifth > planEndsAt ? fifth : planEndsAt;
}
