/**
 * A round "100% ללא תיווך" seal in the hero's top corner, from md up (phones have no room beside the title).
 * Hidden from screen readers: the H1 already says "ללא תיווך".
 */
export function NoBrokerBadge() {
  return (
    <div
      aria-hidden="true"
      className="absolute right-10 top-8 hidden h-32 w-32 -rotate-12 flex-col items-center justify-center rounded-full border-4 border-white bg-brand-600 text-white shadow-xl ring-4 ring-brand-600/40 md:flex lg:right-16 lg:h-36 lg:w-36"
    >
      <span className="text-4xl font-black leading-none lg:text-5xl" dir="ltr">100%</span>
      <span className="mt-1 text-lg font-extrabold leading-none lg:text-xl">ללא תיווך</span>
    </div>
  );
}
