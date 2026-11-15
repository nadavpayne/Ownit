-- Which "פרסום בתשלום" terms the seller of a paid listing agreed to, and when. Empty for existing listings.
ALTER TABLE "Business"
  ADD COLUMN "paidTermsVersion" TEXT,
  ADD COLUMN "paidTermsAcceptedAt" TIMESTAMP(3);
