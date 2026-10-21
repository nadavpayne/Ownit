// Whether the add-business wizard asks for a plan and payment before publishing.
// Only the mock provider exists, and it refuses to run on the live site (see ./index.ts),
// so payments are on for local development and Vercel previews only. On the live site
// "פרסום העסק" publishes for free, as before. Turn this on once a real provider is in place.
export const PAYMENTS_ENABLED =
  process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_VERCEL_ENV === "preview";
