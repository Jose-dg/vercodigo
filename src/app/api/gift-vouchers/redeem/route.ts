import { NextRequest, NextResponse } from "next/server";

import { withAuth } from "@/lib/auth/guard";
import { redeemVoucher } from "@/modules/gift-vouchers/service";
import { readBody, voucherErrorResponse } from "@/modules/gift-vouchers/http";
import { redeemSchema } from "../schemas";

export const POST = withAuth("redeem", "GiftVoucher", async (req: NextRequest, _ctx, _ability, user) => {
    try {
        const body = await readBody(req, redeemSchema);
        return NextResponse.json(await redeemVoucher(user, body), { headers: { "Cache-Control": "no-store" } });
    } catch (error) {
        return voucherErrorResponse(error, "redeem");
    }
});
