import { NextRequest, NextResponse } from "next/server";

import { withAuth } from "@/lib/auth/guard";
import { reverseRedemption } from "@/modules/gift-vouchers/service";
import { readBody, voucherErrorResponse } from "@/modules/gift-vouchers/http";
import { reverseSchema } from "../../../schemas";

type Context = { params: Promise<{ id: string }> };

/** Reversar una redención: solo OWNER y GENERAL_ADMIN (update). */
export const POST = withAuth("update", "GiftVoucher", async (req: NextRequest, ctx: Context, _ability, user) => {
    try {
        const { id } = await ctx.params;
        const { reason } = await readBody(req, reverseSchema);
        return NextResponse.json(await reverseRedemption(user, { movementId: id, reason }));
    } catch (error) {
        return voucherErrorResponse(error, "reverse");
    }
});
