// Draft content (unreviewed guides, FAQ answers marked TODO) shows in local development and
// on Vercel previews so it can be reviewed, and never on the live site.
// NEXT_PUBLIC_VERCEL_ENV, not VERCEL_ENV: client components (the FAQ) read this too.
export const SHOW_DRAFTS = process.env.NODE_ENV === "development" || (process.env.NEXT_PUBLIC_APP_ENV ?? process.env.NEXT_PUBLIC_VERCEL_ENV) === "preview";
