/**
 * Hitos del embudo de pauta (cuenta_aprobada, primera_recarga, primera_compra) y
 * deduplicación de eventos a Meta CAPI, contra una base LOCAL desechable.
 *
 *   TEST_DATABASE_URL=postgresql://<user>@localhost:5432/diemsas_growth_test \
 *     npm run test:growth-integration
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, beforeEach, test } from "node:test";

const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
if (!testDatabaseUrl) throw new Error("TEST_DATABASE_URL es obligatoria");
if (!["localhost", "127.0.0.1", "::1"].includes(new URL(testDatabaseUrl).hostname)) {
    throw new Error("TEST_DATABASE_URL debe apuntar a una base local desechable");
}
process.env.DATABASE_URL = testDatabaseUrl;
process.env.META_CAPI_ACCESS_TOKEN = "test-token";

// Llamadas a Graph capturadas en lugar de salir a internet.
const graphCalls: { url: string; body: Record<string, unknown> }[] = [];
const realFetch = globalThis.fetch;
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.startsWith("https://graph.facebook.com/")) {
        graphCalls.push({ url, body: JSON.parse(String(init?.body)) });
        return new Response('{"events_received":1}', { status: 200 });
    }
    return realFetch(input, init);
}) as typeof fetch;

let prisma: typeof import("@/lib/prisma").default;
let milestones: typeof import("@/lib/tracking/milestones");
let tracking: typeof import("@/lib/tracking/track-event");

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Los hitos corren en segundo plano: espera a que el log quede estable. */
async function settle() {
    for (let i = 0; i < 50; i += 1) {
        const pending = await prisma.trackingEventLog.count({ where: { status: "pending" } });
        if (!pending) {
            await sleep(80);
            if (!(await prisma.trackingEventLog.count({ where: { status: "pending" } }))) return;
        }
        await sleep(40);
    }
}

async function company(email: string, phone = "3001234567") {
    const created = await prisma.company.create({
        data: { name: `Tienda ${email}`, taxId: randomUUID(), email, phone },
        select: { id: true, email: true, phone: true },
    });
    await prisma.wallet.create({ data: { companyId: created.id } });
    return created;
}

async function lead(params: { email: string; whatsapp?: string; marketingConsent: boolean }) {
    const attributionId = randomUUID();
    await prisma.marketingAttribution.create({
        data: {
            id: attributionId, marketingConsent: params.marketingConsent, segment: "tienda_gamer",
            fbp: params.marketingConsent ? "fb.1.1767607200000.1234567890" : null,
            fbc: params.marketingConsent ? "fb.1.1767607200000.IwAR1abc" : null,
            firstSource: "meta", firstCampaign: "test", firstLandingPage: "/", firstAt: new Date(),
        },
    });
    const id = randomUUID();
    await prisma.marketingLead.create({
        data: {
            id, formVersion: "test", audience: "stores", name: "Ana", role: "Dueña", workEmail: params.email,
            whatsapp: params.whatsapp ?? "+57 311 999 0000", companyName: "Tienda", country: "CO", businessType: "Tienda de videojuegos",
            consent: true, landingPath: "/", attributionId, consentPolicyVersion: "2026-12-04",
        },
    });
    return id;
}

async function movement(companyId: string, data: { type: "RECHARGE" | "CONSUMPTION"; amount: number; codePurchaseId?: string; cardActivationId?: string; createdAt?: Date }) {
    const wallet = await prisma.wallet.findUniqueOrThrow({ where: { companyId } });
    return prisma.walletTransaction.create({
        data: { walletId: wallet.id, occurredAtSource: "LEDGER_EVENT", status: "CONFIRMED", ...data },
        select: { id: true },
    });
}

before(async () => {
    prisma = (await import("@/lib/prisma")).default;
    milestones = await import("@/lib/tracking/milestones");
    tracking = await import("@/lib/tracking/track-event");
});

beforeEach(async () => {
    graphCalls.length = 0;
    await prisma.trackingEventLog.deleteMany();
    await prisma.marketingLead.deleteMany();
    await prisma.marketingAttribution.deleteMany();
    await prisma.walletTransaction.deleteMany();
    await prisma.wallet.deleteMany();
    await prisma.company.deleteMany();
    await prisma.systemConfig.upsert({
        where: { key: "MARKETING_MEASUREMENT_SETTINGS" },
        create: { key: "MARKETING_MEASUREMENT_SETTINGS", value: "" },
        update: {},
    });
    await prisma.systemConfig.update({
        where: { key: "MARKETING_MEASUREMENT_SETTINGS" },
        data: {
            value: JSON.stringify({
                enabled: true, measurementId: "G-TEST123", propertyId: "", cookiebotId: "00000000-0000-0000-0000-000000000000",
                metaPixelId: "123456789012", metaTestEventCode: "TEST123", conversionValueMode: "margin", estimatedMargin: 0.075,
            }),
        },
    });
});

after(async () => {
    await prisma.$disconnect();
    globalThis.fetch = realFetch;
});

test("crear la empresa enlaza la solicitud por WhatsApp y envía CompleteRegistration una vez", async () => {
    const leadId = await lead({ email: "otra@persona.co", whatsapp: "+57 300 123 4567", marketingConsent: true });
    const store = await company("compras@tienda.co", "300-123-4567");
    milestones.trackAccountApproved(store);
    milestones.trackAccountApproved(store);
    await settle();

    const linked = await prisma.marketingLead.findUniqueOrThrow({ where: { id: leadId } });
    assert.equal(linked.companyId, store.id);
    assert.ok(linked.linkedAt);
    assert.equal(graphCalls.length, 1);
    const [event] = graphCalls[0].body.data as Record<string, unknown>[];
    assert.equal(event.event_name, "CompleteRegistration");
    assert.equal(event.event_id, `cuenta_aprobada:${store.id}`);
    assert.equal(event.action_source, "system_generated");
    assert.equal(graphCalls[0].body.test_event_code, "TEST123");
    const userData = event.user_data as Record<string, unknown>;
    assert.equal(userData.fbc, "fb.1.1767607200000.IwAR1abc");
    assert.ok(Array.isArray(userData.em));
    const log = await prisma.trackingEventLog.findUniqueOrThrow({ where: { eventId: `cuenta_aprobada:${store.id}` } });
    assert.equal(log.status, "sent");
    assert.equal(log.leadId, leadId);
});

test("sin consentimiento de marketing se enlaza el lead pero no se envía nada a Meta", async () => {
    const leadId = await lead({ email: "compras@sinconsent.co", marketingConsent: false });
    const store = await company("Compras@SinConsent.co");
    milestones.trackAccountApproved(store);
    await settle();
    assert.equal((await prisma.marketingLead.findUniqueOrThrow({ where: { id: leadId } })).companyId, store.id);
    assert.equal(graphCalls.length, 0);
    assert.equal(await prisma.trackingEventLog.count(), 0);
});

test("primera_recarga y primera_compra se envían solo para el primer movimiento, aun en paralelo", async () => {
    await lead({ email: "compras@nueva.co", marketingConsent: true });
    const store = await company("compras@nueva.co");
    await milestones.linkLeadToCompany(store);

    const firstRecharge = await movement(store.id, { type: "RECHARGE", amount: 500_000, createdAt: new Date(Date.now() - 1000) });
    const secondRecharge = await movement(store.id, { type: "RECHARGE", amount: 200_000 });
    milestones.trackFirstRecharge(store.id, secondRecharge.id);
    milestones.trackFirstRecharge(store.id, firstRecharge.id);

    const firstPurchase = randomUUID();
    await movement(store.id, { type: "CONSUMPTION", amount: 1_000_000, codePurchaseId: firstPurchase, createdAt: new Date(Date.now() - 1000) });
    const activation = randomUUID();
    await movement(store.id, { type: "CONSUMPTION", amount: 80_000, cardActivationId: activation });
    milestones.trackFirstPurchase(store.id, { codePurchaseId: firstPurchase });
    milestones.trackFirstPurchase(store.id, { codePurchaseId: firstPurchase });
    milestones.trackFirstPurchase(store.id, { cardActivationId: activation });
    await settle();

    const names = graphCalls.map((call) => (call.body.data as Record<string, unknown>[])[0].event_name).sort();
    assert.deepEqual(names, ["Purchase", "primera_recarga"]);
    const purchase = graphCalls.find((call) => (call.body.data as Record<string, unknown>[])[0].event_name === "Purchase")!;
    assert.deepEqual((purchase.body.data as Record<string, unknown>[])[0].custom_data, { value: 75_000, currency: "COP" });
    const recharge = graphCalls.find((call) => (call.body.data as Record<string, unknown>[])[0].event_name === "primera_recarga")!;
    assert.deepEqual((recharge.body.data as Record<string, unknown>[])[0].custom_data, { value: 500_000, currency: "COP" });
});

test("una empresa con historial previo nunca dispara primera_compra", async () => {
    await lead({ email: "compras@antigua.co", marketingConsent: true });
    const store = await company("compras@antigua.co");
    await milestones.linkLeadToCompany(store);
    await movement(store.id, { type: "CONSUMPTION", amount: 50_000, codePurchaseId: randomUUID(), createdAt: new Date("2026-06-01T00:00:00Z") });
    const now = randomUUID();
    await movement(store.id, { type: "CONSUMPTION", amount: 70_000, codePurchaseId: now });
    milestones.trackFirstPurchase(store.id, { codePurchaseId: now });
    await settle();
    assert.equal(graphCalls.length, 0);
});

test("un event_id repetido no se reenvía y sin píxel configurado queda omitido", async () => {
    const input = {
        eventName: "lead" as const, eventId: randomUUID(), actionSource: "website" as const,
        user: { email: "ana@tienda.co", fbp: "fb.1.1767607200000.1234567890" },
    };
    const results = await Promise.all([tracking.dispatchTrackingEvent(input), tracking.dispatchTrackingEvent(input)]);
    assert.deepEqual(results.map((result) => result.status).sort(), ["duplicate", "queued"]);
    await settle();
    assert.equal(graphCalls.length, 1);

    await prisma.systemConfig.update({
        where: { key: "MARKETING_MEASUREMENT_SETTINGS" },
        data: { value: JSON.stringify({ enabled: true, measurementId: "G-TEST123", propertyId: "", cookiebotId: "00000000-0000-0000-0000-000000000000" }) },
    });
    const skipped = await tracking.dispatchTrackingEvent({ ...input, eventId: randomUUID() });
    assert.deepEqual(skipped, { status: "skipped", reason: "pixel_not_configured" });
    assert.equal(graphCalls.length, 1);
});
