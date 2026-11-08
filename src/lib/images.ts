/**
 * Everyday photos (mostly CC0 / public domain, from Wikimedia Commons) used for
 * listings whose seller hasn't sent real photos. Anything served from this folder
 * is labeled "תמונה להמחשה" so buyers never mistake it for a photo of the actual
 * business.
 */
export const ILLUSTRATIVE_IMAGE_PREFIX = "/images/illustrative/";

export function isIllustrativeImage(url: string | null | undefined): boolean {
  return !!url && url.startsWith(ILLUSTRATIVE_IMAGE_PREFIX);
}

export type ImageCredit = { author: string; license: string; licenseUrl: string; sourceUrl: string };

// Photos whose license (CC BY / BY-SA) requires crediting the photographer
const IMAGE_CREDITS: Record<string, ImageCredit> = {
  [`${ILLUSTRATIVE_IMAGE_PREFIX}aluminium-extrusion-line.jpg`]: {
    author: "Swoolverton",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Al_extrusion_machine_with_dies.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}shop-packing-parcel.jpg`]: {
    author: "Meanwell Packaging",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Sticking_a_label_onto_a_parcel_for_shipping.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}zimmer-room-jacuzzi.jpg`]: {
    author: "Itamar Grinberg / Israel Ministry of Tourism",
    license: "CC BY-SA 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:ZIMMER_IN_GALILEE_INSIDE_VIEW_ITAMAR_GRINBERG_IMOT_(13997832348).jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}ice-cream-gelato-display.jpg`]: {
    author: "Alessio Damato",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Italian_ice_cream.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}beauty-salon-interior.jpg`]: {
    author: "Shixart1985",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Interior_view_of_modern_beauty_salon.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}pilates-reformer-room.jpg`]: {
    author: "Ajrehman",
    license: "CC BY 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by/3.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:STOTTPILATES_Studio.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}pilates-reformer-class.jpg`]: {
    author: "Red CreaDeporte",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Pilates_(9956372676).jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}barbershop-barbers-at-work.jpg`]: {
    author: "EkowBK",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Barbers_at_work.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}hummus-plate.jpg`]: {
    author: "Orenrosenfeld",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Hummus_plate.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}dog-kennel-yard.jpg`]: {
    author: "Kd rome",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Running_in_the_grass_yard@Affectionate_Pet_Care.JPG",
  },
};

export function getImageCredit(url: string | null | undefined): ImageCredit | null {
  return (url && IMAGE_CREDITS[url]) || null;
}

/** Every credited photo, for the licenses page. */
export function allImageCredits(): (ImageCredit & { file: string })[] {
  return Object.entries(IMAGE_CREDITS).map(([url, credit]) => ({ file: url.slice(ILLUSTRATIVE_IMAGE_PREFIX.length), ...credit }));
}
