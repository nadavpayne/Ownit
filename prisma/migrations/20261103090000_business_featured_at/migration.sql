-- When a listing was last added to "עסקים נבחרים"; the home page shows the most recent first.
ALTER TABLE "Business" ADD COLUMN "featuredAt" TIMESTAMP(3);

-- Listings already featured keep their current order (it followed createdAt until now).
UPDATE "Business" SET "featuredAt" = "createdAt" WHERE "isFeatured" = true;
