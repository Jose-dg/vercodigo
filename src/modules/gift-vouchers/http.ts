import "server-only";

import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";

import { AppError } from "@/lib/errors";

/** Respuesta uniforme de las rutas de bonos: AppError con su estado, lo demás 500. */
export function voucherErrorResponse(error: unknown, scope: string) {
    if (error instanceof AppError) {
        return NextResponse.json({ error: error.code, message: error.message, details: error.details }, { status: error.status });
    }
    if (error instanceof ZodError) {
        return NextResponse.json({ error: "BAD_REQUEST", message: "Revisa los datos enviados.", details: error.issues }, { status: 400 });
    }
    console.error(`[gift-vouchers/${scope}]`, error);
    return NextResponse.json({ error: "INTERNAL", message: "Error inesperado. Intenta de nuevo." }, { status: 500 });
}

export async function readBody<T>(req: Request, schema: ZodType<T>): Promise<T> {
    const raw = await req.json().catch(() => null);
    return schema.parse(raw);
}
