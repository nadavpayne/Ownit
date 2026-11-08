-- AlterTable
ALTER TABLE "SavedSearch" ADD COLUMN     "sentListingIds" TEXT[] DEFAULT ARRAY[]::TEXT[];
