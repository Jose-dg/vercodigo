/** Formato de los bonos en pantalla (sin dependencias de servidor). */
export type VoucherStatus = "INACTIVE" | "ACTIVE" | "FROZEN" | "CANCELLED";
export type MovementType = "ACTIVATION" | "REDEMPTION" | "REVERSAL" | "CANCELLATION";

export type VoucherView = {
    id: string;
    form: "DIGITAL" | "PHYSICAL";
    codeLast4: string;
    status: VoucherStatus;
    statusReason: string | null;
    expired: boolean;
    currency: string;
    initialAmount: string | null;
    balance: string;
    expiresAt: string | null;
    activatedAt: string | null;
    buyerName: string | null;
    buyerPhone: string | null;
    buyerEmail: string | null;
    paymentMethod: string | null;
    paymentReference: string | null;
    createdAt: string;
    issuingStore: { id: string; name: string } | null;
};

export type MovementView = {
    id: string;
    type: MovementType;
    amount: string;
    balanceAfter: string;
    reference: string | null;
    note: string | null;
    reversesId: string | null;
    reversed: boolean;
    createdAt: string;
    store: { id: string; name: string } | null;
    user: { id: string; name: string };
};

export function formatMoney(amount: string | number | null | undefined, currency = "COP"): string {
    const value = Number(amount ?? 0);
    return new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency,
        minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
        maximumFractionDigits: 2,
    }).format(value);
}

export function formatDay(iso: string | null | undefined): string {
    if (!iso) return "Sin vencimiento";
    return new Date(iso).toLocaleDateString("es-CO", { year: "numeric", month: "short", day: "numeric" });
}

export function formatMoment(iso: string): string {
    return new Date(iso).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" });
}

export const STATUS_LABEL: Record<VoucherStatus, string> = {
    INACTIVE: "Sin vender",
    ACTIVE: "Activo",
    FROZEN: "Congelado",
    CANCELLED: "Anulado",
};

export const MOVEMENT_LABEL: Record<MovementType, string> = {
    ACTIVATION: "Venta del bono",
    REDEMPTION: "Redención",
    REVERSAL: "Reverso",
    CANCELLATION: "Anulación",
};

export const PAYMENT_METHODS = [
    { value: "CASH", label: "Efectivo" },
    { value: "TRANSFER", label: "Transferencia" },
    { value: "BREB", label: "Bre-B" },
    { value: "CARD", label: "Tarjeta" },
    { value: "OTHER", label: "Otro" },
] as const;

/** Estado que ve el cajero: un bono activo pero vencido o sin saldo no se puede usar. */
export function voucherState(voucher: Pick<VoucherView, "status" | "expired" | "balance">): { label: string; tone: "ok" | "warn" | "off" } {
    if (voucher.status === "ACTIVE" && voucher.expired) return { label: "Vencido", tone: "off" };
    if (voucher.status === "ACTIVE" && Number(voucher.balance) <= 0) return { label: "Agotado", tone: "off" };
    if (voucher.status === "ACTIVE") return { label: "Activo", tone: "ok" };
    if (voucher.status === "FROZEN") return { label: "Congelado", tone: "warn" };
    return { label: STATUS_LABEL[voucher.status], tone: "off" };
}

/** Clave de idempotencia por intento: un doble clic reusa la misma. */
export function newAttemptKey(): string {
    return crypto.randomUUID();
}

/** El lector de /scan o /activate leyó el QR de un bono: devuelve el código del fragmento. */
export function giftVoucherCodeFromScan(text: string): string | null {
    try {
        const url = new URL(text.trim());
        if (url.pathname.replace(/\/+$/, "") === "/bono" && url.hash.length > 1) return decodeURIComponent(url.hash.slice(1));
    } catch {
        // No es una URL: no es un QR de bono.
    }
    return null;
}

export async function fetchJson<T>(input: string, init?: RequestInit): Promise<T> {
    const response = await fetch(input, { cache: "no-store", ...init, headers: { "Content-Type": "application/json", ...init?.headers } });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
        const message = typeof data?.message === "string" ? data.message : "No se pudo completar la operación.";
        throw Object.assign(new Error(message), { status: response.status, code: data?.error, details: data?.details });
    }
    return data as T;
}
