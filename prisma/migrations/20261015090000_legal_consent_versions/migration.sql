-- Which terms / privacy policy version a user or inquirer agreed to (additive, nullable)
ALTER TABLE "User" ADD COLUMN "termsAcceptedAt" TIMESTAMP(3),
ADD COLUMN "termsVersion" TEXT,
ADD COLUMN "privacyVersion" TEXT;

ALTER TABLE "Lead" ADD COLUMN "privacyVersion" TEXT;
