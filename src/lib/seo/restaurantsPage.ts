// Extra text for the restaurants group page (/businesses/category/restaurants, all cities): the
// "למסירה" wording buyers also search for. No UI.

export const RESTAURANTS_SLUG = "restaurants";

export const RESTAURANTS_LEAD = "מסעדות, בתי קפה, פיצריות ומאפיות למכירה ולמסירה, ישירות מהבעלים וללא עמלת תיווך.";

// The singular forms buyers type ("מאפייה למכירה", "פיצרייה למכירה"), pointing at the type pages below the results
export const RESTAURANTS_TYPES_LINE = "מחפשים מאפייה, פיצרייה או בית קפה למכירה? לכל אחד מהם יש עמוד משלו, בקישורים שבהמשך הדף.";

/** Meta description, with the live listing count. */
export function restaurantsDescription(count: number): string {
  const live = count === 1 ? "עסק אחד פעיל בתחום" : `${count} עסקים פעילים בתחום`;
  return count > 0 ? `${RESTAURANTS_LEAD} ${live}. סננו לפי מחיר, אזור ומחזור.` : `${RESTAURANTS_LEAD} סננו לפי מחיר, אזור ומחזור.`;
}


