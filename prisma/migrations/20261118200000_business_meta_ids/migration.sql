-- The seller's Meta browser ids (_fbp / _fbc cookies), saved with the order only when they accepted
-- cookies, so the Purchase sent to Meta's Conversions API when the listing is paid can be matched.
ALTER TABLE "Business"
  ADD COLUMN "metaFbp" TEXT,
  ADD COLUMN "metaFbc" TEXT;
