-- One bank transfer credits a wallet once, whether it was registered by hand
-- (MANUAL) or confirmed through the Bre-B review (BRE_B). Before this, a Bre-B
-- credit stored the top-up's short reference and the index only covered
-- MANUAL, so the same transfer could be credited twice.
-- Existing Bre-B credits keep their short reference and do not collide.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM "WalletTransaction"
        WHERE "type" = 'RECHARGE' AND "method" IN ('MANUAL', 'BRE_B') AND "externalReference" IS NOT NULL
        GROUP BY "walletId", "externalReference" HAVING count(*) > 1
    ) THEN
        RAISE EXCEPTION 'Duplicate top-up references per wallet across MANUAL and BRE_B: resolve them before migrating';
    END IF;
END $$;

DROP INDEX "WalletTransaction_manual_recharge_reference_key";

CREATE UNIQUE INDEX "WalletTransaction_recharge_bank_reference_key"
    ON "WalletTransaction"("walletId", "externalReference")
    WHERE "type" = 'RECHARGE' AND "method" IN ('MANUAL', 'BRE_B') AND "externalReference" IS NOT NULL;
