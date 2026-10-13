-- Revenue ranges above 1M change from 1–3M / 3–5M / 5M+ to 1–2M / 2–4M / 4M+.
-- Rows with an exact annual revenue are re-bucketed by it (lower bound inclusive);
-- the rest fall back to the closest new range.
ALTER TYPE "RevenueRange" RENAME TO "RevenueRange_old";

CREATE TYPE "RevenueRange" AS ENUM ('UP_TO_500K', 'FROM_500K_TO_1M', 'FROM_1M_TO_2M', 'FROM_2M_TO_4M', 'ABOVE_4M');

ALTER TABLE "BusinessFinancials" ALTER COLUMN "revenueRange" TYPE "RevenueRange" USING (
  CASE
    WHEN "revenueRange"::text IN ('FROM_1M_TO_3M', 'FROM_3M_TO_5M', 'ABOVE_5M') AND "annualRevenue" >= 4000000 THEN 'ABOVE_4M'
    WHEN "revenueRange"::text IN ('FROM_1M_TO_3M', 'FROM_3M_TO_5M', 'ABOVE_5M') AND "annualRevenue" >= 2000000 THEN 'FROM_2M_TO_4M'
    WHEN "revenueRange"::text IN ('FROM_1M_TO_3M', 'FROM_3M_TO_5M', 'ABOVE_5M') AND "annualRevenue" >= 1000000 THEN 'FROM_1M_TO_2M'
    WHEN "revenueRange"::text = 'FROM_1M_TO_3M' THEN 'FROM_1M_TO_2M'
    WHEN "revenueRange"::text = 'FROM_3M_TO_5M' THEN 'FROM_2M_TO_4M'
    WHEN "revenueRange"::text = 'ABOVE_5M' THEN 'ABOVE_4M'
    ELSE "revenueRange"::text
  END
)::"RevenueRange";

DROP TYPE "RevenueRange_old";
