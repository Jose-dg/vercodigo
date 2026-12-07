-- CreateEnum
CREATE TYPE "GiftVoucherForm" AS ENUM ('DIGITAL', 'PHYSICAL');

-- CreateEnum
CREATE TYPE "GiftVoucherStatus" AS ENUM ('INACTIVE', 'ACTIVE', 'FROZEN', 'CANCELLED');

-- CreateEnum
CREATE TYPE "GiftVoucherMovementType" AS ENUM ('ACTIVATION', 'REDEMPTION', 'REVERSAL', 'CANCELLATION');

-- AlterTable
ALTER TABLE "Company" ADD COLUMN     "giftVoucherValidityMonths" INTEGER NOT NULL DEFAULT 12;

-- CreateTable
CREATE TABLE "GiftVoucher" (
    "id" UUID NOT NULL,
    "companyId" TEXT NOT NULL,
    "issuingStoreId" TEXT,
    "form" "GiftVoucherForm" NOT NULL,
    "codeDigest" TEXT NOT NULL,
    "codeLast4" TEXT NOT NULL,
    "status" "GiftVoucherStatus" NOT NULL DEFAULT 'INACTIVE',
    "statusReason" TEXT,
    "statusChangedAt" TIMESTAMPTZ(3),
    "currency" TEXT NOT NULL DEFAULT 'COP',
    "initialAmount" DECIMAL(18,2),
    "balance" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "version" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMPTZ(3),
    "activatedAt" TIMESTAMPTZ(3),
    "activatedById" TEXT,
    "buyerName" TEXT,
    "buyerPhone" TEXT,
    "buyerEmail" TEXT,
    "paymentMethod" TEXT,
    "paymentReference" TEXT,
    "batchId" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GiftVoucher_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GiftVoucherBatch" (
    "id" UUID NOT NULL,
    "companyId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GiftVoucherBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GiftVoucherMovement" (
    "id" UUID NOT NULL,
    "voucherId" UUID NOT NULL,
    "type" "GiftVoucherMovementType" NOT NULL,
    "amount" DECIMAL(18,2) NOT NULL,
    "balanceAfter" DECIMAL(18,2) NOT NULL,
    "storeId" TEXT,
    "userId" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "reference" TEXT,
    "note" TEXT,
    "reversesId" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GiftVoucherMovement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GiftVoucher_codeDigest_key" ON "GiftVoucher"("codeDigest");

-- CreateIndex
CREATE INDEX "GiftVoucher_companyId_status_idx" ON "GiftVoucher"("companyId", "status");

-- CreateIndex
CREATE INDEX "GiftVoucher_batchId_idx" ON "GiftVoucher"("batchId");

-- CreateIndex
CREATE INDEX "GiftVoucherBatch_companyId_idx" ON "GiftVoucherBatch"("companyId");

-- CreateIndex
CREATE UNIQUE INDEX "GiftVoucherMovement_idempotencyKey_key" ON "GiftVoucherMovement"("idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "GiftVoucherMovement_reversesId_key" ON "GiftVoucherMovement"("reversesId");

-- CreateIndex
CREATE INDEX "GiftVoucherMovement_voucherId_createdAt_idx" ON "GiftVoucherMovement"("voucherId", "createdAt");

-- AddForeignKey
ALTER TABLE "GiftVoucher" ADD CONSTRAINT "GiftVoucher_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GiftVoucher" ADD CONSTRAINT "GiftVoucher_issuingStoreId_fkey" FOREIGN KEY ("issuingStoreId") REFERENCES "Store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GiftVoucher" ADD CONSTRAINT "GiftVoucher_activatedById_fkey" FOREIGN KEY ("activatedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GiftVoucher" ADD CONSTRAINT "GiftVoucher_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "GiftVoucherBatch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GiftVoucherBatch" ADD CONSTRAINT "GiftVoucherBatch_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GiftVoucherBatch" ADD CONSTRAINT "GiftVoucherBatch_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GiftVoucherMovement" ADD CONSTRAINT "GiftVoucherMovement_voucherId_fkey" FOREIGN KEY ("voucherId") REFERENCES "GiftVoucher"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GiftVoucherMovement" ADD CONSTRAINT "GiftVoucherMovement_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GiftVoucherMovement" ADD CONSTRAINT "GiftVoucherMovement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GiftVoucherMovement" ADD CONSTRAINT "GiftVoucherMovement_reversesId_fkey" FOREIGN KEY ("reversesId") REFERENCES "GiftVoucherMovement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

