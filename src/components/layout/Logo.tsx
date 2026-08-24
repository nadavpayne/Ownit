export function Logo({ className = "" }: { className?: string }) {
  return (
    <span
      dir="ltr"
      role="img"
      aria-label="Ownit"
      className={`inline-flex items-baseline font-poppins font-extrabold tracking-tight text-navy-900 ${className}`}
    >
      <span aria-hidden="true" className="inline-flex items-baseline">
        own
        <span className="relative inline-block">
          ı
          <span className="absolute -top-[0.5em] left-1/2 h-[0.26em] w-[0.26em] -translate-x-1/2 rounded-full bg-brand-500" />
        </span>
        t
      </span>
    </span>
  );
}
