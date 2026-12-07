import { NextRequest, NextResponse } from "next/server";

import { withAuth } from "@/lib/auth/guard";
import { changeVoucherStatus } from "@/modules/gift-vouchers/service";
import { readBody, voucherErrorResponse } from "@/modules/gift-vouchers/http";
import { statusSchema } from "../../schemas";

type Context = { params: Promise<{ id: string }> };

/** Congelar, descongelar o anular: solo OWNER y GENERAL_ADMIN (update). */
export const POST = withAuth("update", "GiftVoucher", async (req: NextRequest, ctx: Context, _ability, user) => {
    try {
        const { id } = await ctx.params;
        const body = await readBody(req, statusSchema);
        return NextResponse.json(await changeVoucherStatus(user, { voucherId: id, ...body }));
    } catch (error) {
        return voucherErrorResponse(error, "status");
    }
});
