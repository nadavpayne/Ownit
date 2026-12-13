/**
 * A round "100% ללא תיווך" badge in the hero's top corner, from md up (phones have no room beside the title):
 * an orange outline ring with a shield, on a light dark wash so it reads over any part of the photo.
 * Hidden from screen readers: the H1 already says "ללא תיווך".
 */
export function NoBrokerBadge() {
  return (
    <div
      aria-hidden="true"
      className="absolute right-10 top-8 hidden h-32 w-32 flex-col items-center justify-center rounded-full border-[3px] border-brand-400 bg-navy-900/35 text-white backdrop-blur-[2px] md:flex lg:right-16 lg:h-36 lg:w-36"
    >
      <ShieldCheckIcon />
      <span className="mt-0.5 text-3xl font-black leading-none lg:text-4xl" dir="ltr">100%</span>
      <span className="mt-1 text-base font-extrabold leading-none lg:text-lg">ללא תיווך</span>
    </div>
  );
}

/** An outline shield with a check mark, in the badge's orange. */
function ShieldCheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7 text-brand-400 lg:h-8 lg:w-8">
      <path d="M12 3l8 3v6c0 5-3.5 8-8 9c-4.5-1-8-4-8-9V6l8-3z" />
      <path d="M9 12l2 2l4-4" />
    </svg>
  );
}
