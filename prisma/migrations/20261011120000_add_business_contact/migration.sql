-- AlterTable
ALTER TABLE "Business" ADD COLUMN     "contactEmail" TEXT,
ADD COLUMN     "contactName" TEXT,
ADD COLUMN     "contactPhone" TEXT,
ADD COLUMN     "useCustomContact" BOOLEAN NOT NULL DEFAULT false;

