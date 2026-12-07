import "server-only";

import { Prisma, type GiftVoucherStatus } from "@prisma/client";

import prisma from "@/lib/prisma";
import { badRequest, conflict, forbidden, notFound, serviceUnavailable } from "@/lib/errors";
import {
    REDEEM_ERROR_MESSAGES,
    canRedeem,
    codeDigest,
    codeLast4,
    expiryFrom,
    formatCode,
    fromCents,
    generateCode,
    isExpired,
    normalizeCode,
    publicBalanceUrl,
    toCents,
} from "./domain";

/**
 * Bonos propios de la tienda (ver docs/bonos.md). Reglas de dinero:
 * - El saldo en caché solo cambia con `updateMany where { id, version }`: si otra
 *   operación ganó, esta se rechaza y nadie gasta dos veces el mismo saldo.
 * - Cada movimiento lleva una llave de idempotencia única: reintentar un clic no
 *   descuenta dos veces.
 * - El código solo existe en claro en la respuesta que lo emite.
 */

export type VoucherActor = {
    id: string;
    role: string;
    companyId: string | null;
    storeId: string | null;
};

const MAX_BATCH = 500;
const MAX_AMOUNT_CENTS = 100_000_000_00; // COP 100 millones

function secret(): string {
    const value = process.env.GIFT_VOUCHER_CODE_SECRET?.trim();
    if (!value) throw serviceUnavailable("Los bonos no están configurados en este entorno.", "GIFT_VOUCHERS_DISABLED");
    return value;
}

function publicBaseUrl(): string {
    return process.env.NEXT_PUBLIC_MARKETING_URL?.trim() || "https://vercode.me";
}

function cents(value: Prisma.Decimal | null): number {
    return value == null ? 0 : Math.round(Number(value) * 100);
}

function parseAmount(amount: number | string): number {
    const value = toCents(amount);
    if (value == null || value <= 0) throw badRequest("Escribe un monto válido, mayor que cero y con máximo dos decimales.");
    if (value > MAX_AMOUNT_CENTS) throw badRequest("El monto supera el máximo permitido para un bono.");
    return value;
}

function requireCompany(actor: VoucherActor): string {
    if (!actor.companyId) throw forbidden("Solo el personal de la empresa emite y redime sus bonos.");
    return actor.companyId;
}

function isUniqueViolation(error: unknown, field?: string): boolean {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") return false;
    if (!field) return true;
    const target = error.meta?.target;
    return Array.isArray(target) ? target.includes(field) : String(target ?? "").includes(field);
}

/** Sede donde ocurre la operación: la del usuario, o la que elija un admin de la empresa. */
async function resolveStore(actor: VoucherActor, companyId: string, requested?: string | null): Promise<string> {
    const storeId = actor.storeId ?? requested ?? null;
    if (!storeId) throw badRequest("Elige la sede donde se hace la operación.");
    if (actor.storeId && requested && requested !== actor.storeId) {
        throw forbidden("Solo puedes operar bonos desde tu sede.");
    }
    const store = await prisma.store.findFirst({ where: { id: storeId, companyId, isActive: true }, select: { id: true } });
    if (!store) throw badRequest("La sede no existe o está inactiva.");
    return store.id;
}

function lookupDigest(code: string): string {
    const normalized = normalizeCode(code);
    if (!normalized) throw badRequest("El código no es válido. Revisa que tenga 12 caracteres.");
    return codeDigest(normalized, secret());
}

const voucherSelect = {
    id: true,
    companyId: true,
    form: true,
    codeLast4: true,
    status: true,
    statusReason: true,
    currency: true,
    initialAmount: true,
    balance: true,
    version: true,
    expiresAt: true,
    activatedAt: true,
    buyerName: true,
    buyerPhone: true,
    buyerEmail: true,
    paymentMethod: true,
    paymentReference: true,
    createdAt: true,
    issuingStore: { select: { id: true, name: true } },
} satisfies Prisma.GiftVoucherSelect;

type VoucherRow = Prisma.GiftVoucherGetPayload<{ select: typeof voucherSelect }>;

export type VoucherView = ReturnType<typeof toView>;

function toView(row: VoucherRow, now = new Date()) {
    return {
        id: row.id,
        form: row.form,
        codeLast4: row.codeLast4,
        status: row.status,
        statusReason: row.statusReason,
        expired: isExpired(row.expiresAt, now),
        currency: row.currency,
        initialAmount: row.initialAmount == null ? null : fromCents(cents(row.initialAmount)),
        balance: fromCents(cents(row.balance)),
        expiresAt: row.expiresAt?.toISOString() ?? null,
        activatedAt: row.activatedAt?.toISOString() ?? null,
        buyerName: row.buyerName,
        buyerPhone: row.buyerPhone,
        buyerEmail: row.buyerEmail,
        paymentMethod: row.paymentMethod,
        paymentReference: row.paymentReference,
        createdAt: row.createdAt.toISOString(),
        issuingStore: row.issuingStore,
    };
}

const movementSelect = {
    id: true,
    type: true,
    amount: true,
    balanceAfter: true,
    reference: true,
    note: true,
    reversesId: true,
    createdAt: true,
    store: { select: { id: true, name: true } },
    user: { select: { id: true, name: true } },
    reversedBy: { select: { id: true } },
} satisfies Prisma.GiftVoucherMovementSelect;

type MovementRow = Prisma.GiftVoucherMovementGetPayload<{ select: typeof movementSelect }>;

function movementView(row: MovementRow) {
    return {
        id: row.id,
        type: row.type,
        amount: fromCents(cents(row.amount)),
        balanceAfter: fromCents(cents(row.balanceAfter)),
        reference: row.reference,
        note: row.note,
        reversesId: row.reversesId,
        reversed: Boolean(row.reversedBy),
        createdAt: row.createdAt.toISOString(),
        store: row.store,
        user: row.user,
    };
}

export type MovementView = ReturnType<typeof movementView>;

type Buyer = { name?: string | null; phone?: string | null; email?: string | null };
type Payment = { method?: string | null; reference?: string | null };

function clean(value?: string | null): string | null {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
}

async function companyExpiry(companyId: string, requested?: Date | null): Promise<Date> {
    const now = new Date();
    if (requested) {
        if (requested.getTime() <= now.getTime()) throw badRequest("La fecha de vencimiento debe ser futura.");
        return requested;
    }
    const company = await prisma.company.findUnique({ where: { id: companyId }, select: { giftVoucherValidityMonths: true } });
    return expiryFrom(now, company?.giftVoucherValidityMonths ?? 12);
}

/** Bono digital: se crea activo y el código se muestra una sola vez. */
export async function issueDigitalVoucher(
    actor: VoucherActor,
    input: { storeId?: string | null; amount: number | string; expiresAt?: Date | null; buyer?: Buyer; payment?: Payment; idempotencyKey: string },
) {
    const companyId = requireCompany(actor);
    const amountCents = parseAmount(input.amount);
    const storeId = await resolveStore(actor, companyId, input.storeId);
    const expiresAt = await companyExpiry(companyId, input.expiresAt);
    const key = `issue:${input.idempotencyKey}`;

    if (await prisma.giftVoucherMovement.findUnique({ where: { idempotencyKey: key }, select: { id: true } })) {
        throw conflict("Este bono ya se emitió. Búscalo en la lista de bonos.", { code: "ALREADY_ISSUED" });
    }

    const code = generateCode();
    const amount = fromCents(amountCents);
    const now = new Date();
    try {
        const voucher = await prisma.giftVoucher.create({
            data: {
                companyId,
                issuingStoreId: storeId,
                form: "DIGITAL",
                codeDigest: codeDigest(code, secret()),
                codeLast4: codeLast4(code),
                status: "ACTIVE",
                initialAmount: amount,
                balance: amount,
                expiresAt,
                activatedAt: now,
                activatedById: actor.id,
                buyerName: clean(input.buyer?.name),
                buyerPhone: clean(input.buyer?.phone),
                buyerEmail: clean(input.buyer?.email)?.toLowerCase() ?? null,
                paymentMethod: clean(input.payment?.method),
                paymentReference: clean(input.payment?.reference),
                movements: {
                    create: { type: "ACTIVATION", amount, balanceAfter: amount, storeId, userId: actor.id, idempotencyKey: key },
                },
            },
            select: voucherSelect,
        });
        return { voucher: toView(voucher), code: formatCode(code), url: publicBalanceUrl(publicBaseUrl(), code) };
    } catch (error) {
        if (isUniqueViolation(error, "idempotencyKey")) {
            throw conflict("Este bono ya se emitió. Búscalo en la lista de bonos.", { code: "ALREADY_ISSUED" });
        }
        throw error;
    }
}

/** Lote de tarjetas físicas para imprimir: inactivas y sin saldo hasta venderse. */
export async function createPhysicalBatch(actor: VoucherActor, input: { companyId: string; quantity: number }) {
    if (!Number.isInteger(input.quantity) || input.quantity < 1 || input.quantity > MAX_BATCH) {
        throw badRequest(`La cantidad debe estar entre 1 y ${MAX_BATCH}.`);
    }
    const company = await prisma.company.findUnique({ where: { id: input.companyId }, select: { id: true, name: true } });
    if (!company) throw notFound("La empresa no existe.");
    const key = secret();
    const codes = new Set<string>();
    while (codes.size < input.quantity) codes.add(generateCode());
    const list = [...codes];

    const batch = await prisma.$transaction(async (tx) => {
        const created = await tx.giftVoucherBatch.create({
            data: { companyId: company.id, quantity: list.length, createdById: actor.id },
            select: { id: true, createdAt: true },
        });
        await tx.giftVoucher.createMany({
            data: list.map((code) => ({
                companyId: company.id,
                form: "PHYSICAL" as const,
                codeDigest: codeDigest(code, key),
                codeLast4: codeLast4(code),
                status: "INACTIVE" as const,
                batchId: created.id,
            })),
        });
        return created;
    });

    const base = publicBaseUrl();
    return {
        batch: { id: batch.id, createdAt: batch.createdAt.toISOString(), quantity: list.length, company },
        cards: list.map((code) => ({ code: formatCode(code), last4: codeLast4(code), url: publicBalanceUrl(base, code) })),
    };
}

async function findForCompany(companyId: string, code: string) {
    const voucher = await prisma.giftVoucher.findUnique({ where: { codeDigest: lookupDigest(code) }, select: voucherSelect });
    // Un bono de otra empresa responde igual que uno inexistente: no se revela que existe.
    if (!voucher || voucher.companyId !== companyId) throw notFound("No encontramos un bono con ese código en tu empresa.");
    return voucher;
}

/** Tarjeta física impresa: al venderla se le asigna el monto y empieza su vigencia. */
export async function activatePhysicalVoucher(
    actor: VoucherActor,
    input: { code: string; storeId?: string | null; amount: number | string; expiresAt?: Date | null; buyer?: Buyer; payment?: Payment; idempotencyKey: string },
) {
    const companyId = requireCompany(actor);
    const amountCents = parseAmount(input.amount);
    const storeId = await resolveStore(actor, companyId, input.storeId);
    const voucher = await findForCompany(companyId, input.code);
    const key = `activate:${input.idempotencyKey}`;

    const replay = await prisma.giftVoucherMovement.findUnique({ where: { idempotencyKey: key }, select: { voucherId: true } });
    if (replay?.voucherId === voucher.id) return { voucher: toView(voucher) };
    if (voucher.form !== "PHYSICAL") throw conflict("Este código es de un bono digital: ya está activo.");
    if (voucher.status !== "INACTIVE") throw conflict("Esta tarjeta ya se activó.", { code: "ALREADY_ACTIVE" });

    const expiresAt = await companyExpiry(companyId, input.expiresAt);
    const amount = fromCents(amountCents);
    try {
        const updated = await prisma.$transaction(async (tx) => {
            await tx.giftVoucherMovement.create({
                data: { voucherId: voucher.id, type: "ACTIVATION", amount, balanceAfter: amount, storeId, userId: actor.id, idempotencyKey: key },
            });
            const claimed = await tx.giftVoucher.updateMany({
                where: { id: voucher.id, version: voucher.version, status: "INACTIVE" },
                data: {
                    status: "ACTIVE",
                    initialAmount: amount,
                    balance: amount,
                    version: { increment: 1 },
                    issuingStoreId: storeId,
                    expiresAt,
                    activatedAt: new Date(),
                    activatedById: actor.id,
                    buyerName: clean(input.buyer?.name),
                    buyerPhone: clean(input.buyer?.phone),
                    buyerEmail: clean(input.buyer?.email)?.toLowerCase() ?? null,
                    paymentMethod: clean(input.payment?.method),
                    paymentReference: clean(input.payment?.reference),
                },
            });
            if (claimed.count !== 1) throw conflict("Esta tarjeta ya se activó.", { code: "ALREADY_ACTIVE" });
            return tx.giftVoucher.findUniqueOrThrow({ where: { id: voucher.id }, select: voucherSelect });
        });
        return { voucher: toView(updated) };
    } catch (error) {
        if (isUniqueViolation(error, "idempotencyKey")) {
            return { voucher: toView(await prisma.giftVoucher.findUniqueOrThrow({ where: { id: voucher.id }, select: voucherSelect })) };
        }
        throw error;
    }
}

async function recentMovements(voucherId: string, take = 50) {
    const rows = await prisma.giftVoucherMovement.findMany({
        where: { voucherId },
        orderBy: { createdAt: "desc" },
        take,
        select: movementSelect,
    });
    return rows.map(movementView);
}

/** Validar en el mostrador: estado, saldo y últimos movimientos. */
export async function lookupVoucher(actor: VoucherActor, code: string) {
    const companyId = requireCompany(actor);
    const voucher = await findForCompany(companyId, code);
    const view = toView(voucher);
    const check = canRedeem(
        { status: voucher.status, balanceCents: cents(voucher.balance), expiresAt: voucher.expiresAt },
        Math.max(1, cents(voucher.balance)),
    );
    return {
        voucher: view,
        redeemable: check.ok,
        blockReason: check.ok ? null : REDEEM_ERROR_MESSAGES[check.code],
        movements: await recentMovements(voucher.id, 10),
    };
}

/** Redimir una parte o todo el saldo. */
export async function redeemVoucher(
    actor: VoucherActor,
    input: { code: string; amount: number | string; storeId?: string | null; reference?: string | null; idempotencyKey: string },
) {
    const companyId = requireCompany(actor);
    const amountCents = parseAmount(input.amount);
    const storeId = await resolveStore(actor, companyId, input.storeId);
    const voucher = await findForCompany(companyId, input.code);
    const key = `redeem:${input.idempotencyKey}`;

    const replay = await prisma.giftVoucherMovement.findUnique({ where: { idempotencyKey: key }, select: movementSelect });
    if (replay) return { voucher: toView(voucher), movement: movementView(replay), replayed: true };

    const check = canRedeem({ status: voucher.status, balanceCents: cents(voucher.balance), expiresAt: voucher.expiresAt }, amountCents);
    if (!check.ok) throw conflict(REDEEM_ERROR_MESSAGES[check.code], { code: check.code });

    const balanceAfter = fromCents(cents(voucher.balance) - amountCents);
    try {
        return await prisma.$transaction(async (tx) => {
            // Primero la llave de idempotencia: un reintento simultáneo espera en el índice
            // único y responde con esta misma redención en vez de un conflicto de saldo.
            const movement = await tx.giftVoucherMovement.create({
                data: {
                    voucherId: voucher.id,
                    type: "REDEMPTION",
                    amount: fromCents(amountCents),
                    balanceAfter,
                    storeId,
                    userId: actor.id,
                    idempotencyKey: key,
                    reference: clean(input.reference),
                },
                select: movementSelect,
            });
            const claimed = await tx.giftVoucher.updateMany({
                where: { id: voucher.id, version: voucher.version, status: "ACTIVE" },
                data: { balance: balanceAfter, version: { increment: 1 } },
            });
            if (claimed.count !== 1) {
                throw conflict("El saldo del bono cambió mientras redimías. Vuelve a consultarlo.", { code: "STALE_BALANCE" });
            }
            const updated = await tx.giftVoucher.findUniqueOrThrow({ where: { id: voucher.id }, select: voucherSelect });
            return { voucher: toView(updated), movement: movementView(movement), replayed: false };
        });
    } catch (error) {
        if (isUniqueViolation(error, "idempotencyKey")) {
            const existing = await prisma.giftVoucherMovement.findUniqueOrThrow({ where: { idempotencyKey: key }, select: movementSelect });
            const current = await prisma.giftVoucher.findUniqueOrThrow({ where: { id: voucher.id }, select: voucherSelect });
            return { voucher: toView(current), movement: movementView(existing), replayed: true };
        }
        throw error;
    }
}

async function voucherForCompany(companyId: string, voucherId: string) {
    const voucher = await prisma.giftVoucher.findFirst({ where: { id: voucherId, companyId }, select: voucherSelect });
    if (!voucher) throw notFound("El bono no existe.");
    return voucher;
}

/** Devuelve al bono una redención (venta anulada o error del cajero). Una sola vez. */
export async function reverseRedemption(actor: VoucherActor, input: { movementId: string; reason: string }) {
    const companyId = requireCompany(actor);
    const reason = clean(input.reason);
    if (!reason) throw badRequest("Escribe el motivo del reverso.");
    const original = await prisma.giftVoucherMovement.findFirst({
        where: { id: input.movementId, voucher: { companyId } },
        select: { id: true, type: true, amount: true, storeId: true, voucherId: true, reversedBy: { select: { id: true } } },
    });
    if (!original) throw notFound("El movimiento no existe.");
    if (original.type !== "REDEMPTION") throw badRequest("Solo se reversan redenciones.");
    if (original.reversedBy) throw conflict("Esta redención ya se reversó.", { code: "ALREADY_REVERSED" });

    const voucher = await voucherForCompany(companyId, original.voucherId);
    if (voucher.status === "CANCELLED") throw conflict("El bono está anulado: no recibe saldo.");
    const balanceAfter = fromCents(cents(voucher.balance) + cents(original.amount));
    try {
        return await prisma.$transaction(async (tx) => {
            const movement = await tx.giftVoucherMovement.create({
                data: {
                    voucherId: voucher.id,
                    type: "REVERSAL",
                    amount: original.amount,
                    balanceAfter,
                    storeId: original.storeId,
                    userId: actor.id,
                    idempotencyKey: `reverse:${original.id}`,
                    reversesId: original.id,
                    note: reason,
                },
                select: movementSelect,
            });
            const claimed = await tx.giftVoucher.updateMany({
                where: { id: voucher.id, version: voucher.version, status: { not: "CANCELLED" } },
                data: { balance: balanceAfter, version: { increment: 1 } },
            });
            if (claimed.count !== 1) throw conflict("El bono cambió mientras reversabas. Vuelve a intentarlo.", { code: "STALE_BALANCE" });
            const updated = await tx.giftVoucher.findUniqueOrThrow({ where: { id: voucher.id }, select: voucherSelect });
            return { voucher: toView(updated), movement: movementView(movement) };
        });
    } catch (error) {
        if (isUniqueViolation(error)) throw conflict("Esta redención ya se reversó.", { code: "ALREADY_REVERSED" });
        throw error;
    }
}

/** Congelar (pérdida o fraude), descongelar o anular (el saldo restante sale del bono). */
export async function changeVoucherStatus(
    actor: VoucherActor,
    input: { voucherId: string; action: "freeze" | "unfreeze" | "cancel"; reason: string },
) {
    const companyId = requireCompany(actor);
    const reason = clean(input.reason);
    if (!reason) throw badRequest("Escribe el motivo.");
    const voucher = await voucherForCompany(companyId, input.voucherId);

    const transitions: Record<typeof input.action, { from: GiftVoucherStatus[]; to: GiftVoucherStatus }> = {
        freeze: { from: ["ACTIVE"], to: "FROZEN" },
        unfreeze: { from: ["FROZEN"], to: "ACTIVE" },
        cancel: { from: ["INACTIVE", "ACTIVE", "FROZEN"], to: "CANCELLED" },
    };
    const rule = transitions[input.action];
    if (!rule.from.includes(voucher.status)) throw conflict("El bono no está en un estado que permita esta acción.");

    return prisma.$transaction(async (tx) => {
        const remaining = cents(voucher.balance);
        const claimed = await tx.giftVoucher.updateMany({
            where: { id: voucher.id, version: voucher.version },
            data: {
                status: rule.to,
                statusReason: reason,
                statusChangedAt: new Date(),
                version: { increment: 1 },
                ...(input.action === "cancel" ? { balance: "0.00" } : {}),
            },
        });
        if (claimed.count !== 1) throw conflict("El bono cambió mientras lo actualizabas. Vuelve a intentarlo.", { code: "STALE_BALANCE" });
        if (input.action === "cancel" && remaining > 0) {
            await tx.giftVoucherMovement.create({
                data: {
                    voucherId: voucher.id,
                    type: "CANCELLATION",
                    amount: fromCents(remaining),
                    balanceAfter: "0.00",
                    userId: actor.id,
                    idempotencyKey: `cancel:${voucher.id}`,
                    note: reason,
                },
            });
        }
        return { voucher: toView(await tx.giftVoucher.findUniqueOrThrow({ where: { id: voucher.id }, select: voucherSelect })) };
    });
}

export type VoucherListFilter = { status?: GiftVoucherStatus | "EXPIRED" | "EXPIRING"; storeId?: string; last4?: string };

/** Lista y saldo vivo: lo que la empresa debe a sus clientes en bonos. */
export async function listVouchers(actor: VoucherActor, filter: VoucherListFilter = {}) {
    const companyId = requireCompany(actor);
    const now = new Date();
    const soon = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const where: Prisma.GiftVoucherWhereInput = { companyId };
    if (filter.status === "EXPIRED") Object.assign(where, { status: "ACTIVE", expiresAt: { lt: now } });
    else if (filter.status === "EXPIRING") Object.assign(where, { status: "ACTIVE", expiresAt: { gte: now, lt: soon } });
    else if (filter.status) where.status = filter.status;
    if (filter.storeId) where.issuingStoreId = filter.storeId;
    if (filter.last4) where.codeLast4 = filter.last4.toUpperCase();

    const live: Prisma.GiftVoucherWhereInput = { companyId, status: "ACTIVE", OR: [{ expiresAt: null }, { expiresAt: { gte: now } }] };
    const [rows, outstanding, company] = await Promise.all([
        prisma.giftVoucher.findMany({ where, orderBy: { createdAt: "desc" }, take: 200, select: voucherSelect }),
        prisma.giftVoucher.aggregate({ where: live, _sum: { balance: true }, _count: true }),
        prisma.company.findUnique({ where: { id: companyId }, select: { giftVoucherValidityMonths: true } }),
    ]);
    return {
        vouchers: rows.map((row) => toView(row, now)),
        outstanding: { balance: fromCents(cents(outstanding._sum.balance)), count: outstanding._count },
        validityMonths: company?.giftVoucherValidityMonths ?? 12,
    };
}

export async function getVoucher(actor: VoucherActor, voucherId: string) {
    const companyId = requireCompany(actor);
    const voucher = await voucherForCompany(companyId, voucherId);
    return { voucher: toView(voucher), movements: await recentMovements(voucher.id, 200) };
}

export async function updateValidityMonths(actor: VoucherActor, months: number) {
    const companyId = requireCompany(actor);
    if (!Number.isInteger(months) || months < 1 || months > 60) throw badRequest("La vigencia debe estar entre 1 y 60 meses.");
    await prisma.company.update({ where: { id: companyId }, data: { giftVoucherValidityMonths: months } });
    return { validityMonths: months };
}

/** Consulta pública del cliente final: solo saldo, vencimiento y la tienda. */
export async function publicVoucherBalance(code: string) {
    const normalized = normalizeCode(code);
    if (!normalized) return null;
    const voucher = await prisma.giftVoucher.findUnique({
        where: { codeDigest: codeDigest(normalized, secret()) },
        select: { status: true, balance: true, currency: true, expiresAt: true, company: { select: { name: true } } },
    });
    if (!voucher) return null;
    return {
        status: voucher.status,
        expired: isExpired(voucher.expiresAt),
        balance: fromCents(cents(voucher.balance)),
        currency: voucher.currency,
        expiresAt: voucher.expiresAt?.toISOString() ?? null,
        storeName: voucher.company.name,
    };
}
