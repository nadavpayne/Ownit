-- The advertising plan bought in the wizard. Existing listings become "basic" with no plan details.
CREATE TYPE "ListingTier" AS ENUM ('basic', 'featured', 'fast');

ALTER TABLE "Business"
  ADD COLUMN "tier" "ListingTier" NOT NULL DEFAULT 'basic',
  ADD COLUMN "planMonths" INTEGER,
  ADD COLUMN "planMonthlyPrice" INTEGER,
  ADD COLUMN "planTotalPrice" INTEGER;
