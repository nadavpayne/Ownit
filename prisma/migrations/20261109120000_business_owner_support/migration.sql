-- The seller says whether they will support (ליווי) the buyer after the sale. Null: not asked (non-sale listings, older listings).
ALTER TABLE "Business" ADD COLUMN IF NOT EXISTS "ownerSupport" BOOLEAN;
