import { descriptionStrength } from "@/lib/descriptionStrength";

const STRIPES = "repeating-linear-gradient(135deg, rgb(255 255 255 / 22%) 0 10px, transparent 10px 20px)";

/** Bar above a listing description: fills and changes color as the seller writes more. */
export function DescriptionMeter({ text }: { text: string }) {
  const { message, color, percent } = descriptionStrength(text);
  return (
    <div className="relative mb-3 flex h-10 items-center overflow-hidden rounded-full bg-slate-100 px-4">
      <div
        aria-hidden="true"
        className={`absolute inset-y-0 start-0 transition-[width,background-color] duration-300 motion-reduce:transition-none ${color}`}
        style={{ width: `${percent}%`, backgroundImage: STRIPES }}
      />
      {/* Announced only when the level changes, since the text is the same until then */}
      <p aria-live="polite" className="relative truncate text-sm font-semibold text-slate-800">
        {message}
      </p>
    </div>
  );
}
