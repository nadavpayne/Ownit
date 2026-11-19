-- The seller's message after the sale (from WhatsApp, with their OK) and when they sent it. Empty for existing listings.
ALTER TABLE "Business"
  ADD COLUMN "soldMessage" TEXT,
  ADD COLUMN "soldMessageAt" TIMESTAMP(3);
