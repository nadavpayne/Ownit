import Image from "next/image";

const LOGO_ASPECT_RATIO = 750 / 241;

export function Logo({ className = "", height = 28 }: { className?: string; height?: number }) {
  return (
    <Image
      src="/brand/logo.png"
      alt="Ownit"
      width={Math.round(height * LOGO_ASPECT_RATIO)}
      height={height}
      className={`site-logo h-auto ${className}`}
      priority
    />
  );
}
