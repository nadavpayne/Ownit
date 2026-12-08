-- The seller says whether the listing is published through a broker (true) or directly by the owner (false). Null: older listings, not asked.
ALTER TABLE "Business" ADD COLUMN IF NOT EXISTS "viaBroker" BOOLEAN;
