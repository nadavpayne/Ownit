-- Financials step rework: revenue range, owner profit, rent, other costs, trend,
-- public visibility (exact vs range) and turnover-verification documents.
-- Drops avgMonthlyIncome / hasProfitLossReport / monthlyOperatingCosts (replaced
-- by the new fields and the document upload). Amounts become whole shekels.
-- CreateEnum
CREATE TYPE "RevenueRange" AS ENUM ('UP_TO_500K', 'FROM_500K_TO_1M', 'FROM_1M_TO_3M', 'FROM_3M_TO_5M', 'ABOVE_5M');

-- CreateEnum
CREATE TYPE "BusinessTrend" AS ENUM ('GROWING', 'STABLE', 'DECLINING');

-- CreateEnum
CREATE TYPE "FinancialsVisibility" AS ENUM ('EXACT', 'RANGE');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('NONE', 'PENDING', 'VERIFIED', 'REJECTED');

-- AlterTable
ALTER TABLE "Business" ADD COLUMN     "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'NONE';

-- AlterTable
ALTER TABLE "BusinessFinancials" DROP COLUMN "avgMonthlyIncome",
DROP COLUMN "hasProfitLossReport",
DROP COLUMN "monthlyOperatingCosts",
ADD COLUMN     "financialsVisibility" "FinancialsVisibility" NOT NULL DEFAULT 'RANGE',
ADD COLUMN     "monthlyRent" INTEGER,
ADD COLUMN     "otherMonthlyCosts" INTEGER,
ADD COLUMN     "ownerMonthlyProfit" INTEGER,
ADD COLUMN     "revenueRange" "RevenueRange",
ADD COLUMN     "trend" "BusinessTrend",
ALTER COLUMN "annualRevenue" SET DATA TYPE INTEGER USING ROUND("annualRevenue")::INTEGER;

-- CreateTable
CREATE TABLE "VerificationDocument" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VerificationDocument_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "VerificationDocument_businessId_idx" ON "VerificationDocument"("businessId");

-- AddForeignKey
ALTER TABLE "VerificationDocument" ADD CONSTRAINT "VerificationDocument_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;

