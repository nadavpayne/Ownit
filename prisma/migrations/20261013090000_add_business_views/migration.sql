-- CreateTable
CREATE TABLE "BusinessView" (
    "businessId" TEXT NOT NULL,
    "visitorId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BusinessView_pkey" PRIMARY KEY ("businessId","visitorId","day")
);

-- CreateIndex
CREATE INDEX "BusinessView_businessId_day_idx" ON "BusinessView"("businessId", "day");

-- AddForeignKey
ALTER TABLE "BusinessView" ADD CONSTRAINT "BusinessView_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;

