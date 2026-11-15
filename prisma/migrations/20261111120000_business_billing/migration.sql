-- Paid plans: 90-day packages paid once (lib/pricing). Every listing already in the database
-- gets billingStatus 'legacy_free' (the column default) and is never charged.
CREATE TYPE "BillingStatus" AS ENUM ('legacy_free', 'pending', 'paid', 'failed');

ALTER TABLE "Business"
  ADD COLUMN "billingStatus" "BillingStatus" NOT NULL DEFAULT 'legacy_free',
  ADD COLUMN "planAmount" INTEGER,
  ADD COLUMN "planInstallments" INTEGER,
  ADD COLUMN "planStartsAt" TIMESTAMP(3),
  ADD COLUMN "planEndsAt" TIMESTAMP(3),
  ADD COLUMN "planAutoRenew" BOOLEAN NOT NULL DEFAULT false;

-- The monthly-plan columns of the earlier draft (20261101120000). No listing has a value in them.
ALTER TABLE "Business"
  DROP COLUMN "planMonths",
  DROP COLUMN "planMonthlyPrice",
  DROP COLUMN "planTotalPrice";
