import { NextRequest, NextResponse } from "next/server";

import { withAuth } from "@/lib/auth/guard";
import { issueDigitalVoucher, listVouchers, type VoucherListFilter } from "@/modules/gift-vouchers/service";
import { readBody, voucherErrorResponse } from "@/modules/gift-vouchers/http";
import { issueSchema } from "./schemas";

const STATUS_FILTERS = new Set(["INACTIVE", "ACTIVE", "FROZEN", "CANCELLED", "EXPIRED", "EXPIRING"]);

export const GET = withAuth("read", "GiftVoucher", async (req: NextRequest, _ctx, _ability, user) => {
    try {
        const params = req.nextUrl.searchParams;
        const status = params.get("status");
        const filter: VoucherListFilter = {
            status: status && STATUS_FILTERS.has(status) ? (status as VoucherListFilter["status"]) : undefined,
            storeId: params.get("storeId") || undefined,
            last4: params.get("last4")?.trim().slice(0, 4) || undefined,
        };
        return NextResponse.json(await listVouchers(user, filter));
    } catch (error) {
        return voucherErrorResponse(error, "list");
    }
});

/** Vender un bono digital: devuelve el código una sola vez. */
export const POST = withAuth("create", "GiftVoucher", async (req: NextRequest, _ctx, _ability, user) => {
    try {
        const body = await readBody(req, issueSchema);
        const result = await issueDigitalVoucher(user, { ...body, buyer: body.buyer ?? undefined, payment: body.payment ?? undefined });
        return NextResponse.json(result, { status: 201, headers: { "Cache-Control": "no-store" } });
    } catch (error) {
        return voucherErrorResponse(error, "issue");
    }
});
