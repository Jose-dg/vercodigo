import { NextRequest, NextResponse } from "next/server";

import { withAuth } from "@/lib/auth/guard";
import { getVoucher } from "@/modules/gift-vouchers/service";
import { voucherErrorResponse } from "@/modules/gift-vouchers/http";

type Context = { params: Promise<{ id: string }> };

export const GET = withAuth("read", "GiftVoucher", async (_req: NextRequest, ctx: Context, _ability, user) => {
    try {
        const { id } = await ctx.params;
        return NextResponse.json(await getVoucher(user, id));
    } catch (error) {
        return voucherErrorResponse(error, "detail");
    }
});
