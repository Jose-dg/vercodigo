import { NextResponse } from "next/server";

import { withAuth } from "@/lib/auth/guard";
import { listPlatformPendingTopUps, topUpsEnabled } from "@/services/wallet/gateway-topup.service";

/**
 * GET /api/wallets/topups/pending — top-ups waiting for finance across every
 * company. Platform only: withAuth('manage', 'Wallet') lets through only
 * SUPER_ADMIN and SYSTEM_ADMIN. Read-only; approval is in the staff console.
 */
async function handler() {
    if (!(await topUpsEnabled())) {
        return NextResponse.json({ enabled: false, topUps: [] });
    }
    try {
        return NextResponse.json({ enabled: true, topUps: await listPlatformPendingTopUps() });
    } catch (error) {
        console.error("[wallets/topups/pending]", error instanceof Error ? error.message : error);
        return NextResponse.json(
            { error: "TOPUPS_UNAVAILABLE", message: "No se pudieron consultar las recargas por aprobar." },
            { status: 503 },
        );
    }
}

export const GET = withAuth("manage", "Wallet", handler);
