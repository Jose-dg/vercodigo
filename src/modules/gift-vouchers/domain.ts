/**
 * Bonos propios de la tienda: reglas puras (sin base ni red) para que las pruebas
 * corran con `node --test`.
 *
 * Código: 12 caracteres en base32 Crockford (unos 60 bits), mostrado como
 * XXXX-XXXX-XXXX. Sin I, L, O ni U para que no se confunda al dictarlo o teclearlo;
 * al normalizar, O→0 e I/L→1. Solo se guarda su HMAC: el código no se puede
 * recuperar de la base.
 */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const CODE_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
export const CODE_LENGTH = 12;
/** Ruta pública donde el cliente consulta su saldo; el código va en el fragmento. */
export const PUBLIC_BALANCE_PATH = "/bono";

export type MovementType = "ACTIVATION" | "REDEMPTION" | "REVERSAL" | "CANCELLATION";

export function generateCode(): string {
    // 32 símbolos = 5 bits: cada byte aleatorio se reduce sin sesgo (256 % 32 === 0).
    const bytes = randomBytes(CODE_LENGTH);
    let code = "";
    for (const byte of bytes) code += CODE_ALPHABET[byte % 32];
    return code;
}

export function formatCode(normalized: string): string {
    return normalized.match(/.{1,4}/g)?.join("-") ?? normalized;
}

/**
 * Acepta lo que llegue del lector o del teclado: el código con o sin guiones, en
 * minúsculas, o la URL del QR (`https://vercode.me/bono#XXXX-XXXX-XXXX`).
 * Devuelve null si no es un código válido.
 */
export function normalizeCode(input: string): string | null {
    let raw = input.trim();
    const hash = raw.lastIndexOf("#");
    if (hash !== -1) raw = raw.slice(hash + 1);
    const cleaned = raw
        .toUpperCase()
        .replace(/[\s-]/g, "")
        .replace(/O/g, "0")
        .replace(/[IL]/g, "1");
    if (cleaned.length !== CODE_LENGTH) return null;
    for (const char of cleaned) if (!CODE_ALPHABET.includes(char)) return null;
    return cleaned;
}

export function codeDigest(normalized: string, secret: string): string {
    if (!secret) throw new Error("GIFT_VOUCHER_CODE_SECRET no está configurado");
    return createHmac("sha256", secret).update(`gift-voucher:${normalized}`).digest("hex");
}

export function digestMatches(normalized: string, digest: string, secret: string): boolean {
    const expected = Buffer.from(codeDigest(normalized, secret), "hex");
    const actual = Buffer.from(digest, "hex");
    return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function codeLast4(normalized: string): string {
    return normalized.slice(-4);
}

/** URL que codifica el QR de la tarjeta física: el código no llega al servidor. */
export function publicBalanceUrl(baseUrl: string, normalized: string): string {
    return `${baseUrl.replace(/\/+$/, "")}${PUBLIC_BALANCE_PATH}#${formatCode(normalized)}`;
}

/** Vence al final del mismo día del mes, `months` meses después. */
export function expiryFrom(start: Date, months: number): Date {
    const end = new Date(start);
    const day = end.getDate();
    end.setMonth(end.getMonth() + months);
    // 31-ene + 1 mes no debe saltar a marzo.
    if (end.getDate() < day) end.setDate(0);
    end.setHours(23, 59, 59, 999);
    return end;
}

export function isExpired(expiresAt: Date | null | undefined, now = new Date()): boolean {
    return expiresAt != null && expiresAt.getTime() < now.getTime();
}

/** Montos en pesos con hasta 2 decimales; se trabaja en centavos para no perder precisión. */
export function toCents(amount: number | string): number | null {
    const value = typeof amount === "string" ? Number(amount) : amount;
    if (!Number.isFinite(value)) return null;
    const cents = Math.round(value * 100);
    if (Math.abs(cents - value * 100) > 1e-6) return null;
    return cents;
}

export function fromCents(cents: number): string {
    return (cents / 100).toFixed(2);
}

/** Saldo derivado de los movimientos: debe coincidir siempre con el saldo en caché. */
export function balanceFromMovements(movements: { type: MovementType; amountCents: number }[]): number {
    return movements.reduce((total, movement) => {
        switch (movement.type) {
            case "ACTIVATION":
            case "REVERSAL":
                return total + movement.amountCents;
            case "REDEMPTION":
            case "CANCELLATION":
                return total - movement.amountCents;
        }
    }, 0);
}

export type RedeemCheck =
    | { ok: true }
    | { ok: false; code: "NOT_ACTIVE" | "FROZEN" | "CANCELLED" | "EXPIRED" | "INSUFFICIENT_BALANCE" | "INVALID_AMOUNT" };

export function canRedeem(
    voucher: { status: "INACTIVE" | "ACTIVE" | "FROZEN" | "CANCELLED"; balanceCents: number; expiresAt: Date | null },
    amountCents: number,
    now = new Date(),
): RedeemCheck {
    if (!Number.isInteger(amountCents) || amountCents <= 0) return { ok: false, code: "INVALID_AMOUNT" };
    if (voucher.status === "INACTIVE") return { ok: false, code: "NOT_ACTIVE" };
    if (voucher.status === "FROZEN") return { ok: false, code: "FROZEN" };
    if (voucher.status === "CANCELLED") return { ok: false, code: "CANCELLED" };
    if (isExpired(voucher.expiresAt, now)) return { ok: false, code: "EXPIRED" };
    if (amountCents > voucher.balanceCents) return { ok: false, code: "INSUFFICIENT_BALANCE" };
    return { ok: true };
}

export const REDEEM_ERROR_MESSAGES: Record<Exclude<RedeemCheck, { ok: true }>["code"], string> = {
    NOT_ACTIVE: "El bono no se ha activado: véndelo primero desde Bonos → Vender.",
    FROZEN: "El bono está congelado. Pide a un administrador que lo revise.",
    CANCELLED: "El bono fue anulado.",
    EXPIRED: "El bono está vencido.",
    INSUFFICIENT_BALANCE: "El monto supera el saldo del bono.",
    INVALID_AMOUNT: "Escribe un monto mayor que cero.",
};
