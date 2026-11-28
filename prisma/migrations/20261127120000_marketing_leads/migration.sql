CREATE TYPE "MarketingLeadAudience" AS ENUM ('stores', 'companies');

CREATE TABLE "MarketingLead" (
    "id" UUID NOT NULL,
    "submittedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "formVersion" TEXT NOT NULL,
    "audience" "MarketingLeadAudience" NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "workEmail" TEXT NOT NULL,
    "whatsapp" TEXT,
    "companyName" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "businessType" TEXT,
    "recipientCountRange" TEXT,
    "message" TEXT,
    "consent" BOOLEAN NOT NULL,
    "landingPath" TEXT NOT NULL,
    "referrer" TEXT,
    "utmSource" TEXT,
    "utmMedium" TEXT,
    "utmCampaign" TEXT,
    "utmContent" TEXT,

    CONSTRAINT "MarketingLead_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "MarketingLead_consent_check" CHECK ("consent"),
    CONSTRAINT "MarketingLead_country_check" CHECK ("country" = 'CO'),
    CONSTRAINT "MarketingLead_audience_fields_check" CHECK (
        ("audience" = 'stores' AND COALESCE(BTRIM("whatsapp"), '') <> '' AND COALESCE(BTRIM("businessType"), '') <> '')
        OR ("audience" = 'companies' AND COALESCE(BTRIM("recipientCountRange"), '') <> '')
    )
);

CREATE INDEX "MarketingLead_submittedAt_idx" ON "MarketingLead"("submittedAt");
