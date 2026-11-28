CREATE TABLE "MarketingVisitor" (
    "id" UUID NOT NULL,
    "firstSeenAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "MarketingVisitor_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MarketingPageVisit" (
    "id" UUID NOT NULL,
    "visitorId" UUID NOT NULL,
    "occurredAt" TIMESTAMPTZ(3) NOT NULL,
    "page" TEXT NOT NULL,
    "source" TEXT,
    "medium" TEXT,
    "campaign" TEXT,
    "signedIn" BOOLEAN NOT NULL,
    CONSTRAINT "MarketingPageVisit_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "MarketingPageVisit_page_check" CHECK ("page" IN ('/', '/empresas')),
    CONSTRAINT "MarketingPageVisit_visitorId_fkey" FOREIGN KEY ("visitorId") REFERENCES "MarketingVisitor"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "MarketingPageVisit_occurredAt_idx" ON "MarketingPageVisit"("occurredAt");
CREATE INDEX "MarketingPageVisit_visitorId_occurredAt_idx" ON "MarketingPageVisit"("visitorId", "occurredAt");
