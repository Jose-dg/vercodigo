-- CreateEnum
CREATE TYPE "MarketingSegment" AS ENUM ('tienda_gamer', 'tienda_tecnologia', 'empresa_rewards');

-- CreateEnum
CREATE TYPE "TrackingEventStatus" AS ENUM ('pending', 'sent', 'failed', 'skipped');

-- AlterTable
ALTER TABLE "MarketingLead" ADD COLUMN     "attributionId" UUID,
ADD COLUMN     "companyId" TEXT,
ADD COLUMN     "consentPolicyVersion" TEXT,
ADD COLUMN     "linkedAt" TIMESTAMPTZ(3);

-- CreateTable
CREATE TABLE "MarketingAttribution" (
    "id" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "visitorId" UUID,
    "segment" "MarketingSegment",
    "marketingConsent" BOOLEAN NOT NULL DEFAULT false,
    "fbp" TEXT,
    "fbc" TEXT,
    "firstAt" TIMESTAMPTZ(3),
    "firstSource" TEXT,
    "firstMedium" TEXT,
    "firstCampaign" TEXT,
    "firstContent" TEXT,
    "firstTerm" TEXT,
    "firstFbclid" TEXT,
    "firstGclid" TEXT,
    "firstLiFatId" TEXT,
    "firstLandingPage" TEXT,
    "firstReferrer" TEXT,
    "lastAt" TIMESTAMPTZ(3),
    "lastSource" TEXT,
    "lastMedium" TEXT,
    "lastCampaign" TEXT,
    "lastContent" TEXT,
    "lastTerm" TEXT,
    "lastFbclid" TEXT,
    "lastGclid" TEXT,
    "lastLiFatId" TEXT,
    "lastLandingPage" TEXT,
    "lastReferrer" TEXT,

    CONSTRAINT "MarketingAttribution_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrackingEventLog" (
    "id" UUID NOT NULL,
    "eventId" TEXT NOT NULL,
    "eventName" TEXT NOT NULL,
    "companyId" TEXT,
    "leadId" UUID,
    "status" "TrackingEventStatus" NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastResponse" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sentAt" TIMESTAMPTZ(3),

    CONSTRAINT "TrackingEventLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MarketingAttribution_visitorId_idx" ON "MarketingAttribution"("visitorId");

-- CreateIndex
CREATE UNIQUE INDEX "TrackingEventLog_eventId_key" ON "TrackingEventLog"("eventId");

-- CreateIndex
CREATE INDEX "TrackingEventLog_createdAt_idx" ON "TrackingEventLog"("createdAt");

-- CreateIndex
CREATE INDEX "TrackingEventLog_companyId_idx" ON "TrackingEventLog"("companyId");

-- CreateIndex
CREATE INDEX "MarketingLead_attributionId_idx" ON "MarketingLead"("attributionId");

-- CreateIndex
CREATE INDEX "MarketingLead_companyId_idx" ON "MarketingLead"("companyId");

-- AddForeignKey
ALTER TABLE "MarketingLead" ADD CONSTRAINT "MarketingLead_attributionId_fkey" FOREIGN KEY ("attributionId") REFERENCES "MarketingAttribution"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MarketingLead" ADD CONSTRAINT "MarketingLead_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

