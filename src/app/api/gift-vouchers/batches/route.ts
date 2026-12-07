import { NextRequest, NextResponse } from "next/server";

import { isPlatformRole } from "@/lib/auth/abilities";
import { withAuth } from "@/lib/auth/guard";
import { forbidden } from "@/lib/errors";
import { createPhysicalBatch } from "@/modules/gift-vouchers/service";
import { readBody, voucherErrorResponse } from "@/modules/gift-vouchers/http";
import { batchSchema } from "../schemas";

/** Lote de tarjetas físicas para imprimir. Los códigos solo salen en esta respuesta. */
export const POST = withAuth("create", "GiftVoucherBatch", async (req: NextRequest, _ctx, _ability, user) => {
    try {
        if (!isPlatformRole(user.role)) throw forbidden("Solo la plataforma crea lotes de tarjetas.");
        const body = await readBody(req, batchSchema);
        return NextResponse.json(await createPhysicalBatch(user, body), { status: 201, headers: { "Cache-Control": "no-store" } });
    } catch (error) {
        return voucherErrorResponse(error, "batch");
    }
});
