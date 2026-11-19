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
  [`${ILLUSTRATIVE_IMAGE_PREFIX}kindergarten-play-rug.jpg`]: {
    author: "Shixart1985",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Child_and_adult_play_with_picture_cards_on_a_classroom_rug.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}cleaning-mall-mopping.jpg`]: {
    author: "Arayabee",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:%E0%B8%9A%E0%B8%A3%E0%B8%B4%E0%B8%81%E0%B8%B2%E0%B8%A3%E0%B9%81%E0%B8%A1%E0%B9%88%E0%B8%9A%E0%B9%89%E0%B8%B2%E0%B8%99%E0%B8%97%E0%B8%B3%E0%B8%84%E0%B8%A7%E0%B8%B2%E0%B8%A1%E0%B8%AA%E0%B8%B0%E0%B8%AD%E0%B8%B2%E0%B8%94_%E0%B9%81%E0%B8%9A%E0%B8%9A%E0%B8%9B%E0%B8%A3%E0%B8%B0%E0%B8%88%E0%B8%B3.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}moving-truck-boxes.jpg`]: {
    author: "brownpau",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:An_Overview_of_Moving_Companies_and_Their_Use_of_Moving_Boxes.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}pizzeria-storefront.jpg`]: {
    author: "Marco Correa",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Pizzeria_in_Venice.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}barbershop-checkered-floor.jpg`]: {
    author: "Tamanoeconomico",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Caleb%27s_Chop_Shop.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}garage-car-lifts.jpg`]: {
    author: "W.carter",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Car_repair_garage_in_Brastad.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}hardware-screw-bins.jpg`]: {
    author: "Marek Ślusarczyk (Tupungato) Photo portfolio",
    license: "CC BY 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by/3.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:011_Screws_and_bolts_in_OBI_hardware_store_home_improvement_retail_store_in_Poland.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}office-desk-monitor.jpg`]: {
    author: "Bookmark Content",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Bookmark-inside-office.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}car-wash-bay.jpg`]: {
    author: "Derek Harper",
    license: "CC BY-SA 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Washing_the_car_wash_-_geograph.org.uk_-_3679064.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}garden-lawn-mower.jpg`]: {
    author: "LauraMalkin88",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Westminster_(4).jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}pilates-studio-reformers.jpg`]: {
    author: "Clubpilatesbrest",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Club_Pilates_Brest_kergaradec_studio_pilates_reformer_n%C3%A9ons.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}office-two-at-desk.jpg`]: {
    author: "S.J. de Waard",
    license: "CC BY 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by/3.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:FNV_Belastingservice.JPG",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}laptop-notes-desk.jpg`]: {
    author: "Shixart1985",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Business_professional_engages_in_note-taking_during_a_meeting_at_a_modern_office_desk.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}laundromat-machines.jpg`]: {
    author: "Abraham",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:20260126_laundry_Pralnia_Samoobs%C5%82ugowa_LAUNDROMAT_Katowice_Opolska.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}dog-grooming-poodle.jpg`]: {
    author: "daveynin",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Grooming_Poodle.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}flower-stall.jpg`]: {
    author: "Sergi Larripa (User:SergiL)",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:050529_Barcelona_091.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}server-racks.jpg`]: {
    author: "Indrajit Das",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:139_Server_Room_01.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}car-accessories-shop.jpg`]: {
    author: "Aashaa",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Car_Accessories_Store,_Dhaka_2014.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}gym-machines.jpg`]: {
    author: "R. Henrik Nilsson",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Health_club_in_Gothenburg_Sweden_in_March_2025.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}desert-jeep.jpg`]: {
    author: "dronepicr",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Jeep_tour_in_the_desert_Wahiba_Sands_Bidiya,_Oman_(53698183910).jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}welding-sparks.jpg`]: {
    author: "Navinreddy23",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Students_practicing_Welding_at_Workshop.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}drip-irrigation-rows.jpg`]: {
    author: "Borisshin",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Button_dripper.JPG",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}server-cabinets.jpg`]: {
    author: "Carl Lender from Sunrise, USA",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Server_Room_(22397102849).jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}writing-notebook-laptop.jpg`]: {
    author: "Shixart1985",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Writing_notes_while_using_a_laptop_at_a_desk.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}dumbbells-colorful.jpg`]: {
    author: "Ser Amantio di Nicolao",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Colorful_pile_of_dumbbells_at_the_gym.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}moving-lift-truck.jpg`]: {
    author: "Johann H. Addicks",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Umzugslift.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}facial-treatment-goggles.jpg`]: {
    author: "Gloow europe",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Korean_Gloow_Facial_at_Gloow_Beauty_Treatment.webp",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}laser-clinic-reception.jpg`]: {
    author: "Novaskinclinic",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:The-novaskin-clinic-gurudwara-junction-visakhapatnam-dermatologists-741j1iqfev.webp",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}child-crafts-table.jpg`]: {
    author: "Shixart1985",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:A_young_child_with_long_hair_explores_artistic_activities_at_a_vibrant_table_filled_with_drawing_materials.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}event-banquet-hall.jpg`]: {
    author: "王 威 【風動‧拾光】",
    license: "CC BY-SA 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Taiwanese_guests_enjoying_the_wedding_reception_at_HOLE_Banquet_Hall.jpg",
  },
  [`${ILLUSTRATIVE_IMAGE_PREFIX}bar-copper-counter.jpg`]: {
    author: "Achim Schleuning",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Cocktail-Bar_(Kleines_Phi)_in_Hamburg.jpg",
  },
};

export function getImageCredit(url: string | null | undefined): ImageCredit | null {
  return (url && IMAGE_CREDITS[url]) || null;
}

/** Every credited photo, for the licenses page. */
export function allImageCredits(): (ImageCredit & { file: string })[] {
  return Object.entries(IMAGE_CREDITS).map(([url, credit]) => ({ file: url.slice(ILLUSTRATIVE_IMAGE_PREFIX.length), ...credit }));
}
