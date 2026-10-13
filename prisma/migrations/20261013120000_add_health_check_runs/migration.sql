-- CreateTable
CREATE TABLE "HealthCheckRun" (
    "id" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "durationMs" INTEGER NOT NULL,
    "trigger" TEXT NOT NULL,
    "businessCount" INTEGER NOT NULL,
    "errorCount" INTEGER NOT NULL,
    "warningCount" INTEGER NOT NULL,
    "pagesChecked" BOOLEAN NOT NULL,
    "issues" JSONB NOT NULL,

    CONSTRAINT "HealthCheckRun_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "HealthCheckRun_startedAt_idx" ON "HealthCheckRun"("startedAt");

