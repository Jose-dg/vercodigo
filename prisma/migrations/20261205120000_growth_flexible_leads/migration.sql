-- CreateEnum
CREATE TYPE "MarketingLeadChannel" AS ENUM ('form', 'whatsapp', 'resource');

-- AlterTable
ALTER TABLE "MarketingLead" ADD COLUMN     "channel" "MarketingLeadChannel" NOT NULL DEFAULT 'form',
ADD COLUMN     "city" TEXT,
ADD COLUMN     "refCode" TEXT,
ALTER COLUMN "name" DROP NOT NULL,
ALTER COLUMN "role" DROP NOT NULL,
ALTER COLUMN "workEmail" DROP NOT NULL,
ALTER COLUMN "companyName" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "MarketingLead_refCode_key" ON "MarketingLead"("refCode");


-- Las reglas por audiencia y la autorización se validan en la API (zod), no en la base:
-- un clic de WhatsApp crea un lead sin datos de contacto ni autorización.
ALTER TABLE "MarketingLead" DROP CONSTRAINT "MarketingLead_audience_fields_check";
ALTER TABLE "MarketingLead" DROP CONSTRAINT "MarketingLead_consent_check";
