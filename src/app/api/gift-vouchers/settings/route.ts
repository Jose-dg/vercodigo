import { NextRequest, NextResponse } from "next/server";

import { withAuth } from "@/lib/auth/guard";
import { updateValidityMonths } from "@/modules/gift-vouchers/service";
import { readBody, voucherErrorResponse } from "@/modules/gift-vouchers/http";
import { settingsSchema } from "../schemas";

/** Vigencia por defecto de los bonos de la empresa (parámetro de negocio en la BD). */
export const PATCH = withAuth("update", "GiftVoucher", async (req: NextRequest, _ctx, _ability, user) => {
    try {
        const { validityMonths } = await readBody(req, settingsSchema);
        return NextResponse.json(await updateValidityMonths(user, validityMonths));
    } catch (error) {
        return voucherErrorResponse(error, "settings");
    }
});
