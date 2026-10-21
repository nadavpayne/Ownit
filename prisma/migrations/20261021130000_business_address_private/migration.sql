-- AlterTable
ALTER TABLE "Business" ADD COLUMN "addressPrivate" BOOLEAN NOT NULL DEFAULT false;

-- Listings created before this change were promised the address stays private: keep it that way
UPDATE "Business" SET "addressPrivate" = true WHERE "address" IS NOT NULL;
