// How complete a listing description feels, to nudge sellers to write more. Not a limit:
// past FULL_AT the meter simply stays full.

export const FULL_AT = 300;

const LEVELS = [
  { below: 50, message: "מרגיש לנו שהטקסט קצר מדי", color: "bg-red-400" },
  { below: 120, message: "יופי, המודעה בכיוון הנכון", color: "bg-orange-400" },
  { below: 200, message: "עוד קצת וזה שם", color: "bg-amber-400" },
  { below: FULL_AT, message: "כמעט מושלם", color: "bg-lime-400" },
  { below: Infinity, message: "בול! תיאור מפורט ומושך", color: "bg-emerald-400" },
] as const;

/** The meter's state for a description: its message, color and how full the bar is (0–100). */
export function descriptionStrength(text: string) {
  const length = text.trim().length;
  const { message, color } = LEVELS.find((level) => length < level.below)!;
  return { message, color, percent: Math.min(100, Math.round((length / FULL_AT) * 100)) };
}
