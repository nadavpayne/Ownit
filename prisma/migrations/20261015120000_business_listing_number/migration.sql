-- Human-readable listing number ("מס' מודעה"). Same shape Prisma generates for
-- `Int @default(autoincrement())` (a SERIAL column), but existing listings are
-- numbered from 1001 in createdAt order and new ones continue after the highest.

CREATE SEQUENCE "Business_listingNumber_seq" AS INTEGER;

ALTER TABLE "Business" ADD COLUMN "listingNumber" INTEGER;

UPDATE "Business" AS b
SET "listingNumber" = n.num
FROM (
  SELECT "id", 1000 + ROW_NUMBER() OVER (ORDER BY "createdAt", "id") AS num
  FROM "Business"
) AS n
WHERE b."id" = n."id";

-- Next value: one past the highest backfilled number, or 1001 on an empty table
SELECT setval(
  '"Business_listingNumber_seq"',
  GREATEST(COALESCE((SELECT MAX("listingNumber") FROM "Business"), 1000), 1000) + 1,
  false
);

ALTER TABLE "Business"
  ALTER COLUMN "listingNumber" SET DEFAULT nextval('"Business_listingNumber_seq"'),
  ALTER COLUMN "listingNumber" SET NOT NULL;

ALTER SEQUENCE "Business_listingNumber_seq" OWNED BY "Business"."listingNumber";

CREATE UNIQUE INDEX "Business_listingNumber_key" ON "Business"("listingNumber");
