-- Buyer inquiries (leads): every inquiry lands with the admin, never directly with the seller.
-- LeadActivity keeps the audit trail and (hashed IP) rate-limit data.
-- CreateEnum
CREATE TYPE "LeadBudget" AS ENUM ('UP_TO_250K', 'FROM_250K_TO_500K', 'FROM_500K_TO_1M', 'FROM_1M_TO_3M', 'ABOVE_3M');

-- CreateEnum
CREATE TYPE "LeadTimeframe" AS ENUM ('IMMEDIATE', 'ONE_TO_THREE_MONTHS', 'THREE_TO_SIX_MONTHS', 'JUST_BROWSING');

-- CreateEnum
CREATE TYPE "LeadFinancing" AS ENUM ('YES', 'PARTIAL', 'NO');

-- CreateEnum
CREATE TYPE "InquirerType" AS ENUM ('PRIVATE_BUYER', 'INVESTOR', 'BROKER', 'OTHER');

-- CreateEnum
CREATE TYPE "LeadStatus" AS ENUM ('NEW', 'IN_REVIEW', 'FORWARDED', 'IN_TALKS', 'CLOSED', 'REJECTED', 'ON_HOLD');

-- CreateEnum
CREATE TYPE "LeadRejectionReason" AS ENUM ('BROKER', 'IRRELEVANT_BUDGET', 'UNRELIABLE_DETAILS', 'SPAM', 'OTHER');

-- CreateEnum
CREATE TYPE "NdaStatus" AS ENUM ('NOT_REQUESTED', 'REQUESTED', 'SIGNED');

-- CreateEnum
CREATE TYPE "LeadActivityType" AS ENUM ('CREATED', 'RESUBMITTED', 'STATUS_CHANGED', 'LISTINGS_SUGGESTED');

-- CreateTable
CREATE TABLE "Lead" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "listingId" TEXT,
    "userId" TEXT,
    "fullName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "budgetRange" "LeadBudget",
    "timeframe" "LeadTimeframe",
    "financing" "LeadFinancing",
    "inquirerType" "InquirerType",
    "message" TEXT,
    "newsletterOptIn" BOOLEAN NOT NULL DEFAULT false,
    "status" "LeadStatus" NOT NULL DEFAULT 'NEW',
    "score" INTEGER NOT NULL DEFAULT 0,
    "isBroker" BOOLEAN NOT NULL DEFAULT false,
    "internalNotes" TEXT,
    "rejectionReason" "LeadRejectionReason",
    "rejectionNote" TEXT,
    "suggestedListingIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "forwardedAt" TIMESTAMP(3),
    "userAgent" TEXT,
    "referrer" TEXT,
    "ndaStatus" "NdaStatus",
    "isVerifiedBuyer" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Lead_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LeadActivity" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "type" "LeadActivityType" NOT NULL,
    "fromStatus" "LeadStatus",
    "toStatus" "LeadStatus",
    "note" TEXT,
    "actorId" TEXT,
    "ipHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LeadActivity_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Lead_status_idx" ON "Lead"("status");

-- CreateIndex
CREATE INDEX "Lead_listingId_idx" ON "Lead"("listingId");

-- CreateIndex
CREATE INDEX "Lead_score_idx" ON "Lead"("score");

-- CreateIndex
CREATE INDEX "Lead_createdAt_idx" ON "Lead"("createdAt");

-- CreateIndex
CREATE INDEX "Lead_phone_listingId_idx" ON "Lead"("phone", "listingId");

-- CreateIndex
CREATE INDEX "LeadActivity_leadId_createdAt_idx" ON "LeadActivity"("leadId", "createdAt");

-- CreateIndex
CREATE INDEX "LeadActivity_ipHash_createdAt_idx" ON "LeadActivity"("ipHash", "createdAt");

-- AddForeignKey
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Business"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeadActivity" ADD CONSTRAINT "LeadActivity_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeadActivity" ADD CONSTRAINT "LeadActivity_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

