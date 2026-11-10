// Site traffic shown on the home page, copied by hand from Google Analytics (last 7 days, 3–9 Nov 2026:
// 744 active users, 11,230 views; "visitors" is GA's active users, not registered accounts). Rounded down so the claim stays true.
// shortcut: a manual snapshot, update it from Analytics every week or two; pull from the GA4 Data API if it goes stale.
export const WEEKLY_TRAFFIC = {
  views: 11_000,
  visitors: 700,
};

/** "11,000+" */
export const plusLabel = (n: number) => `${n.toLocaleString("en-US")}+`;
