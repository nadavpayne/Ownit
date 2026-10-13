-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "LeadActivityType" ADD VALUE 'FORWARDED';
ALTER TYPE "LeadActivityType" ADD VALUE 'RESENT';
ALTER TYPE "LeadActivityType" ADD VALUE 'NOTE_ADDED';

-- AlterTable
ALTER TABLE "Lead" ADD COLUMN     "forwardedById" TEXT,
ADD COLUMN     "forwardedWithContact" BOOLEAN,
ADD COLUMN     "shareConsent" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "shareConsentAt" TIMESTAMP(3),
ADD COLUMN     "trafficReferrer" TEXT,
ADD COLUMN     "utmCampaign" TEXT,
ADD COLUMN     "utmMedium" TEXT,
ADD COLUMN     "utmSource" TEXT;

-- AddForeignKey
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_forwardedById_fkey" FOREIGN KEY ("forwardedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

