import Image from "next/image";

/** Text shadow that keeps white hero text readable over the photo */
export const HERO_TITLE_SHADOW = "text-shadow-[0_2px_10px_rgb(0_0_0_/_45%)]";

/**
 * The home hero's photo and darkening overlay, filling the nearest positioned
 * parent. Shared by the home page and the /businesses search header.
 */
export function HeroBackground({ imageClassName = "object-cover" }: { imageClassName?: string }) {
  return (
    <>
      <Image src="/images/hero-mall.png" alt="" fill priority className={imageClassName} sizes="100vw" />
      <div className="a11y-image-overlay absolute inset-0 bg-gradient-to-b from-navy-900/55 via-navy-900/40 to-navy-900/35" />
    </>
  );
}

/**
 * The home page's bright version: the same photo under a white veil instead of a navy one,
 * so dark text reads on it. It runs up behind the site header (see Navbar).
 */
export function BrightHeroBackground() {
  return (
    <>
      <Image src="/images/hero-mall.png" alt="" fill priority className="object-cover object-[center_30%] brightness-[0.98] saturate-125" sizes="100vw" />
      <div className="a11y-image-overlay absolute inset-0 bg-gradient-to-b from-white/40 via-white/26 to-white/5" />
    </>
  );
}
