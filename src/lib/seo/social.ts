import type { Metadata } from "next";
import { DEFAULT_SHARE_DESCRIPTION, DEFAULT_TITLE, SITE_NAME } from "@/lib/seo/site";

// Open Graph / Twitter tags. A page's `openGraph` replaces the layout's whole object
// (no deep merge), so every page builds it from here to keep siteName, locale and the image.

/** The site-wide default share image: app/opengraph-image.tsx (the generic Ownit card). */
export const DEFAULT_SHARE_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: DEFAULT_TITLE };

type ShareImage = { url: string; width?: number; height?: number; alt?: string };

/** openGraph + twitter for a page: same title, description and image on both. */
export function socialMetadata({
  title,
  description = DEFAULT_SHARE_DESCRIPTION,
  url,
  image = DEFAULT_SHARE_IMAGE,
}: {
  title: string;
  description?: string;
  url?: string;
  image?: ShareImage;
}): Pick<Metadata, "openGraph" | "twitter"> {
  return {
    openGraph: { type: "website", siteName: SITE_NAME, locale: "he_IL", title, description, url, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
