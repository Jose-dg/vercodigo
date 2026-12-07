import { NextRequest, NextResponse } from "next/server";

import { withAuth } from "@/lib/auth/guard";
import { tooMany } from "@/lib/errors";
import { createRateLimiter } from "@/lib/marketing/rate-limit";
import { lookupVoucher } from "@/modules/gift-vouchers/service";
import { readBody, voucherErrorResponse } from "@/modules/gift-vouchers/http";
import { lookupSchema } from "../schemas";

// Un cajero consulta pocos bonos por minuto: el límite frena probar códigos al azar.
const isRateLimited = createRateLimiter(30, 60_000);

export const POST = withAuth("read", "GiftVoucher", async (req: NextRequest, _ctx, _ability, user) => {
    try {
        if (isRateLimited(`user:${user.id}`)) throw tooMany("Demasiadas consultas seguidas. Espera un minuto.");
        const { code } = await readBody(req, lookupSchema);
        return NextResponse.json(await lookupVoucher(user, code), { headers: { "Cache-Control": "no-store" } });
    } catch (error) {
        return voucherErrorResponse(error, "lookup");
    }
});
