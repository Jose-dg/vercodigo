import { NextRequest, NextResponse } from "next/server";

import { withAuth } from "@/lib/auth/guard";
import { activatePhysicalVoucher } from "@/modules/gift-vouchers/service";
import { readBody, voucherErrorResponse } from "@/modules/gift-vouchers/http";
import { activateSchema } from "../schemas";

/** Vender una tarjeta física impresa: se le asigna el monto. */
export const POST = withAuth("activate", "GiftVoucher", async (req: NextRequest, _ctx, _ability, user) => {
    try {
        const body = await readBody(req, activateSchema);
        const result = await activatePhysicalVoucher(user, { ...body, buyer: body.buyer ?? undefined, payment: body.payment ?? undefined });
        return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
    } catch (error) {
        return voucherErrorResponse(error, "activate");
    }
});
