import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { createRateLimiter } from "@/lib/marketing/rate-limit";
import { extractRequestContext } from "@/lib/request-context";
import { publicVoucherBalance } from "@/modules/gift-vouchers/service";

// Pública y sin sesión: pocas consultas por IP para que no sirva para adivinar códigos.
const isRateLimited = createRateLimiter(10, 60_000);
const bodySchema = z.object({ code: z.string().trim().min(12).max(200) });
const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(req: NextRequest) {
    const ip = extractRequestContext(req).ipAddress ?? "unknown";
    if (isRateLimited(`ip:${ip}`)) {
        return NextResponse.json({ error: "RATE_LIMIT", message: "Demasiadas consultas. Espera un minuto." }, { status: 429, headers: NO_STORE });
    }
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
        return NextResponse.json({ error: "NOT_FOUND", message: "No encontramos un bono con ese código." }, { status: 404, headers: NO_STORE });
    }
    try {
        const balance = await publicVoucherBalance(parsed.data.code);
        if (!balance) {
            return NextResponse.json({ error: "NOT_FOUND", message: "No encontramos un bono con ese código." }, { status: 404, headers: NO_STORE });
        }
        return NextResponse.json(balance, { headers: NO_STORE });
    } catch (error) {
        console.error("[bono/balance]", error);
        return NextResponse.json({ error: "UNAVAILABLE", message: "No pudimos consultar el saldo. Intenta más tarde." }, { status: 503, headers: NO_STORE });
    }
}
