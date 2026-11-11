// Extra text for the restaurants group page (/businesses/category/restaurants, all cities): the
// "למסירה" wording buyers also search for, and the bakeries section. No UI.

export const RESTAURANTS_SLUG = "restaurants";

export const RESTAURANTS_LEAD = "מסעדות, בתי קפה, פיצריות ומאפיות למכירה ולמסירה, ישירות מהבעלים וללא עמלת תיווך.";

/** Meta description, with the live listing count. */
export function restaurantsDescription(count: number): string {
  const live = count === 1 ? "עסק אחד פעיל בתחום" : `${count} עסקים פעילים בתחום`;
  return count > 0 ? `${RESTAURANTS_LEAD} ${live}. סננו לפי מחיר, אזור ומחזור.` : `${RESTAURANTS_LEAD} סננו לפי מחיר, אזור ומחזור.`;
}

export const BAKERIES = {
  categorySlug: "bakery",
  anchor: "bakeries",
  heading: "מאפיות למכירה",
  text: "מחפשים מאפייה למכירה? כאן תמצאו מאפיות ובתי מאפה שמוצעים ישירות על ידי הבעלים. גם מי שמחפש מאפיה למכירה בעיר מסוימת יכול לסנן לפי עיר.",
};
