/**
 * Bonos propios de la tienda contra una base LOCAL desechable: saldo parcial,
 * concurrencia, idempotencia, reversos y aislamiento entre empresas.
 *
 *   TEST_DATABASE_URL=postgresql://<user>@localhost:5432/diemsas_bonos_test \
 *     npm run test:gift-vouchers-integration
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";

const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
if (!testDatabaseUrl) throw new Error("TEST_DATABASE_URL es obligatoria");
if (!["localhost", "127.0.0.1", "::1"].includes(new URL(testDatabaseUrl).hostname)) {
    throw new Error("TEST_DATABASE_URL debe apuntar a una base local desechable");
}
process.env.DATABASE_URL = testDatabaseUrl;
process.env.GIFT_VOUCHER_CODE_SECRET = "test-gift-voucher-secret";

let prisma: typeof import("@/lib/prisma").default;
let service: typeof import("@/modules/gift-vouchers/service");

type Actor = { id: string; role: string; companyId: string | null; storeId: string | null };
const created: { companies: string[]; users: string[] } = { companies: [], users: [] };

async function tenant(label: string) {
    const company = await prisma.company.create({
        data: { name: `Bonos ${label}`, taxId: randomUUID(), email: `${randomUUID()}@test.local`, phone: "3000000000" },
        select: { id: true },
    });
    created.companies.push(company.id);
    // Con cuentas de facturación (WIP) la sede exige una; sin ellas, no existe el modelo.
    const db = prisma as unknown as Record<string, { create: (args: unknown) => Promise<{ id: string }> } | undefined>;
    const account = db.billingAccount
        ? await db.billingAccount.create({ data: { companyId: company.id, name: "Cuenta general", code: "GENERAL", isDefault: true } })
        : null;
    const storeData = { companyId: company.id, name: `Sede ${label}`, code: randomUUID().slice(0, 8), address: "Calle 1", phone: "3000000000" };
    const store = await prisma.store.create({
        data: (account ? { ...storeData, billingAccountId: account.id } : storeData) as Parameters<typeof prisma.store.create>[0]["data"],
        select: { id: true },
    });
    const user = (role: "OWNER" | "OPERATOR", storeId: string | null) =>
        prisma.user.create({
            data: { email: `${randomUUID()}@test.local`, name: `${role} ${label}`, role, companyId: company.id, storeId },
            select: { id: true, role: true, companyId: true, storeId: true },
        });
    const owner: Actor = await user("OWNER", null);
    const operator: Actor = await user("OPERATOR", store.id);
    return { companyId: company.id, storeId: store.id, owner, operator };
}

before(async () => {
    prisma = (await import("@/lib/prisma")).default;
    service = await import("@/modules/gift-vouchers/service");
});

after(async () => {
    const companyId = { in: created.companies };
    await prisma.giftVoucherMovement.deleteMany({ where: { voucher: { companyId } } });
    await prisma.giftVoucher.deleteMany({ where: { companyId } });
    await prisma.giftVoucherBatch.deleteMany({ where: { companyId } });
    await prisma.user.deleteMany({ where: { OR: [{ companyId }, { id: { in: created.users } }] } });
    await prisma.store.deleteMany({ where: { companyId } });
    const db = prisma as unknown as Record<string, { deleteMany: (args: unknown) => Promise<unknown> } | undefined>;
    await db.billingAccount?.deleteMany({ where: { companyId } });
    await prisma.company.deleteMany({ where: { id: companyId } });
    await prisma.$disconnect();
});

test("emitir, redimir en partes, agotar y reversar", async () => {
    const t = await tenant("flujo");
    const issued = await service.issueDigitalVoucher(t.operator, { amount: 100000, idempotencyKey: randomUUID(), buyer: { name: "Ana" } });
    assert.match(issued.code, /^[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/);
    assert.equal(issued.voucher.balance, "100000.00");

    // El código no queda en la base: solo su HMAC.
    const stored = await prisma.giftVoucher.findUniqueOrThrow({ where: { id: issued.voucher.id } });
    assert.ok(!JSON.stringify(stored).includes(issued.code.replace(/-/g, "")));
    assert.equal(stored.codeLast4, issued.code.slice(-4));

    const first = await service.redeemVoucher(t.operator, { code: issued.code.toLowerCase(), amount: 30000, idempotencyKey: randomUUID(), reference: "F-1" });
    assert.equal(first.voucher.balance, "70000.00");
    const second = await service.redeemVoucher(t.operator, { code: issued.code, amount: "70000", idempotencyKey: randomUUID() });
    assert.equal(second.voucher.balance, "0.00");
    await assert.rejects(service.redeemVoucher(t.operator, { code: issued.code, amount: 1, idempotencyKey: randomUUID() }), /supera el saldo/);

    const reversed = await service.reverseRedemption(t.owner, { movementId: second.movement.id, reason: "Venta anulada" });
    assert.equal(reversed.voucher.balance, "70000.00");
    await assert.rejects(service.reverseRedemption(t.owner, { movementId: second.movement.id, reason: "Otra vez" }), /ya se reversó/);

    // El saldo en caché coincide con la suma de los movimientos.
    const movements = await prisma.giftVoucherMovement.findMany({ where: { voucherId: issued.voucher.id } });
    const sum = movements.reduce((total, m) => total + (["ACTIVATION", "REVERSAL"].includes(m.type) ? 1 : -1) * Number(m.amount), 0);
    assert.equal(sum, 70000);
});

test("dos redenciones simultáneas que superan el saldo: solo pasa una", async () => {
    const t = await tenant("concurrencia");
    const { code } = await service.issueDigitalVoucher(t.operator, { amount: 50000, idempotencyKey: randomUUID() });
    const results = await Promise.allSettled(
        Array.from({ length: 5 }, () => service.redeemVoucher(t.operator, { code, amount: 40000, idempotencyKey: randomUUID() })),
    );
    assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
    const voucher = await prisma.giftVoucher.findFirstOrThrow({ where: { companyId: t.companyId } });
    assert.equal(Number(voucher.balance), 10000);
    assert.equal(await prisma.giftVoucherMovement.count({ where: { voucherId: voucher.id, type: "REDEMPTION" } }), 1);
});

test("repetir el mismo intento no descuenta dos veces", async () => {
    const t = await tenant("idempotencia");
    const { code } = await service.issueDigitalVoucher(t.operator, { amount: 50000, idempotencyKey: randomUUID() });
    const key = randomUUID();
    const [a, b] = await Promise.all([
        service.redeemVoucher(t.operator, { code, amount: 20000, idempotencyKey: key }),
        service.redeemVoucher(t.operator, { code, amount: 20000, idempotencyKey: key }),
    ]);
    assert.equal(a.movement.id, b.movement.id);
    const again = await service.redeemVoucher(t.operator, { code, amount: 20000, idempotencyKey: key });
    assert.equal(again.replayed, true);
    const voucher = await prisma.giftVoucher.findFirstOrThrow({ where: { companyId: t.companyId } });
    assert.equal(Number(voucher.balance), 30000);
});

test("otra empresa no ve el bono; congelado, vencido o anulado no se redime", async () => {
    const t = await tenant("estados");
    const other = await tenant("ajena");
    const { code, voucher } = await service.issueDigitalVoucher(t.operator, { amount: 20000, idempotencyKey: randomUUID() });
    await assert.rejects(service.lookupVoucher(other.operator, code), /No encontramos/);
    await assert.rejects(service.redeemVoucher(other.operator, { code, amount: 1000, idempotencyKey: randomUUID() }), /No encontramos/);

    await service.changeVoucherStatus(t.owner, { voucherId: voucher.id, action: "freeze", reason: "Reporte de pérdida" });
    await assert.rejects(service.redeemVoucher(t.operator, { code, amount: 1000, idempotencyKey: randomUUID() }), /congelado/);
    await service.changeVoucherStatus(t.owner, { voucherId: voucher.id, action: "unfreeze", reason: "Lo encontró" });

    await prisma.giftVoucher.update({ where: { id: voucher.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    await assert.rejects(service.redeemVoucher(t.operator, { code, amount: 1000, idempotencyKey: randomUUID() }), /vencido/);
    const lookup = await service.lookupVoucher(t.operator, code);
    assert.equal(lookup.redeemable, false);

    const cancelled = await service.changeVoucherStatus(t.owner, { voucherId: voucher.id, action: "cancel", reason: "Fraude" });
    assert.equal(cancelled.voucher.balance, "0.00");
    assert.equal(await prisma.giftVoucherMovement.count({ where: { voucherId: voucher.id, type: "CANCELLATION" } }), 1);
});

test("un operador solo redime desde su sede; el dueño elige la sede", async () => {
    const t = await tenant("sedes");
    const other = await tenant("sede-ajena");
    const { code } = await service.issueDigitalVoucher(t.owner, { amount: 10000, storeId: t.storeId, idempotencyKey: randomUUID() });
    await assert.rejects(service.redeemVoucher(t.operator, { code, amount: 1000, storeId: other.storeId, idempotencyKey: randomUUID() }), /tu sede/);
    await assert.rejects(service.redeemVoucher(t.owner, { code, amount: 1000, idempotencyKey: randomUUID() }), /Elige la sede/);
    await assert.rejects(service.redeemVoucher(t.owner, { code, amount: 1000, storeId: other.storeId, idempotencyKey: randomUUID() }), /no existe/);
    const ok = await service.redeemVoucher(t.owner, { code, amount: 1000, storeId: t.storeId, idempotencyKey: randomUUID() });
    assert.equal(ok.movement.store?.id, t.storeId);
});

test("tarjeta física: lote sin saldo, se activa una vez al venderla", async () => {
    const t = await tenant("fisica");
    const platform = await prisma.user.create({
        data: { email: `${randomUUID()}@test.local`, name: "Plataforma", role: "SUPER_ADMIN" },
        select: { id: true, role: true, companyId: true, storeId: true },
    });
    created.users.push(platform.id);
    {
        const batch = await service.createPhysicalBatch(platform, { companyId: t.companyId, quantity: 3 });
        assert.equal(batch.cards.length, 3);
        assert.match(batch.cards[0].url, /\/bono#/);
        const card = batch.cards[0];
        await assert.rejects(service.redeemVoucher(t.operator, { code: card.code, amount: 1000, idempotencyKey: randomUUID() }), /no se ha activado/);

        const key = randomUUID();
        const activated = await service.activatePhysicalVoucher(t.operator, { code: card.code, amount: 50000, idempotencyKey: key });
        assert.equal(activated.voucher.status, "ACTIVE");
        assert.equal(activated.voucher.balance, "50000.00");
        const replay = await service.activatePhysicalVoucher(t.operator, { code: card.code, amount: 50000, idempotencyKey: key });
        assert.equal(replay.voucher.id, activated.voucher.id);
        await assert.rejects(service.activatePhysicalVoucher(t.operator, { code: card.code, amount: 50000, idempotencyKey: randomUUID() }), /ya se activó/);

        const publicView = await service.publicVoucherBalance(card.url);
        assert.equal(publicView?.balance, "50000.00");
        assert.equal(publicView?.storeName, "Bonos fisica");
        assert.equal(await service.publicVoucherBalance("AAAA-AAAA-AAAA"), null);
    }
});
