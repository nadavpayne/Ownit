import type { PlanId } from "@/lib/pricing";

// Flat illustrations for the plan cards: the same small shop, moving up a level per plan.
// Ownit colours only (orange, navy, white, light greys). Decorative, so hidden from screen readers.

const ORANGE = "#fe7313";
const NAVY = "#0b2d4a";
const GREY = "#e7ebf0";
const GREY_DARK = "#c9d1db";

/** The shop front every plan starts from: awning, window, door. `sign` is drawn above the door. */
function Shop({ sign }: { sign: "plain" | "lit" | "sold" }) {
  const signFill = sign === "plain" ? "#ffffff" : ORANGE;
  const signText = sign === "plain" ? NAVY : "#ffffff";
  return (
    <g>
      {/* ground */}
      <rect x="10" y="104" width="140" height="4" rx="2" fill={GREY_DARK} />
      {/* walls */}
      <rect x="34" y="50" width="92" height="54" rx="3" fill="#ffffff" stroke={NAVY} strokeWidth="3" />
      {/* awning: navy and white stripes with a scalloped edge */}
      <path d="M28 38h104l-6 14H34z" fill={NAVY} />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${40 + i * 24} 38h12l-2 14h-12z`} fill="#ffffff" />
      ))}
      <path d="M34 52q6 7 12 0q6 7 12 0q6 7 12 0q6 7 12 0q6 7 12 0q6 7 12 0q6 7 12 0" fill="none" stroke={NAVY} strokeWidth="3" strokeLinejoin="round" />
      {/* window */}
      <rect x="42" y="64" width="34" height="26" rx="2" fill={GREY} stroke={NAVY} strokeWidth="2.5" />
      <path d="M59 64v26" stroke={NAVY} strokeWidth="2" />
      {/* door */}
      <rect x="86" y="64" width="30" height="40" rx="2" fill={GREY} stroke={NAVY} strokeWidth="2.5" />
      <circle cx="109" cy="85" r="2" fill={NAVY} />
      {/* sign on the door: "למכירה" or "נמכר" */}
      {sign !== "plain" && <rect x="74" y="62" width="54" height="26" rx="8" fill={ORANGE} opacity="0.25" />}
      <rect x="79" y="67" width="44" height="17" rx="3" fill={signFill} stroke={NAVY} strokeWidth="2" />
      <text x="101" y="79.5" textAnchor="middle" fontFamily="Heebo, sans-serif" fontWeight="800" fontSize="11" fill={signText}>
        {sign === "sold" ? "נמכר" : "למכירה"}
      </text>
    </g>
  );
}

/** Spotlight beam and sparkles for the featured shop. */
function Spotlight() {
  return (
    <g>
      <path d="M148 4 70 104h60z" fill={ORANGE} opacity="0.14" />
      <rect x="140" y="0" width="16" height="9" rx="3" fill={NAVY} transform="rotate(35 148 4)" />
      <path d="M138 52l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill={ORANGE} />
    </g>
  );
}

/** Speed lines and a small rocket for the fast-sale shop (its sign already says "נמכר"). */
function Rocket() {
  return (
    <g>
      {[60, 72, 84].map((y, i) => (
        <path key={y} d={`M${4 + i * 3} ${y}h${20 - i * 4}`} stroke={ORANGE} strokeWidth="3" strokeLinecap="round" />
      ))}
      {/* rocket over the roof, heading up and right */}
      <g transform="rotate(40 136 20)">
        <path d="M136 4c7 6 9 16 6 26h-12c-3-10-1-20 6-26z" fill="#ffffff" stroke={NAVY} strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="136" cy="15" r="3.5" fill={ORANGE} stroke={NAVY} strokeWidth="1.5" />
        <path d="M130 24l-6 8h7zM142 24l6 8h-7z" fill={NAVY} />
        <path d="M132 31q4 9 8 0" fill={ORANGE} />
      </g>
      <path d="M22 18l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill={ORANGE} />
    </g>
  );
}

/** The illustration at the top of a plan card. */
export function PlanIllustration({ plan, className = "" }: { plan: PlanId; className?: string }) {
  return (
    <svg viewBox="0 0 160 112" aria-hidden="true" focusable="false" className={className}>
      {plan === "featured" && <Spotlight />}
      {plan === "fast" && <Rocket />}
      <Shop sign={plan === "basic" ? "plain" : plan === "featured" ? "lit" : "sold"} />
    </svg>
  );
}
