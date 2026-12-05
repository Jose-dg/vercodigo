import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { NextRequest } from "next/server";

const databaseUrl = process.env.TEST_DATABASE_URL;
if (!databaseUrl) throw new Error("TEST_DATABASE_URL es obligatoria");
const database = new URL(databaseUrl);
if (!["localhost", "127.0.0.1", "[::1]"].includes(database.hostname) || !database.pathname.endsWith("_test")) {
  throw new Error("TEST_DATABASE_URL debe apuntar a una base de prueba local (*_test)");
}
process.env.DATABASE_URL = databaseUrl;

let prisma: typeof import("@/lib/prisma").default;
let POST: typeof import("@/app/api/leads/route").POST;
before(async () => {
  ({ default: prisma } = await import("@/lib/prisma"));
  ({ POST } = await import("@/app/api/leads/route"));
});
const runId = randomUUID();
const store = {
  audience: "stores",
  name: " Ana Gómez ",
  role: "Compras",
  workEmail: ` Stores-${runId}@EXAMPLE.COM `,
  whatsapp: "+57 300 000 0000",
  companyName: "Tienda de prueba",
  country: "CO",
  businessType: "Tienda de videojuegos",
  message: "  ",
  consent: true,
  attribution: { landingPath: "/", referrer: "https://example.com/catalogo?private=1#section", utmSource: " boletin " },
};

function submit(body: object, ip: string) {
  return POST(new NextRequest("http://localhost/api/leads", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Forwarded-For": ip },
    body: JSON.stringify(body),
  }));
}

const testLeads = { workEmail: { contains: runId } };
after(async () => {
  try {
    await prisma.marketingLead.deleteMany({ where: testLeads });
  } finally {
    await prisma.$disconnect();
  }
});

test("guarda solicitudes de tiendas y empresas con los campos que corresponden", async () => {
  const storeResponse = await submit(store, "192.0.2.1");
  assert.equal(storeResponse.status, 201);
  const { requestId: storeId, persisted } = await storeResponse.json();
  assert.equal(persisted, true);
  const stored = await prisma.marketingLead.findUniqueOrThrow({ where: { id: storeId } });
  assert.equal(stored.audience, "stores");
  assert.equal(stored.name, "Ana Gómez");
  assert.equal(stored.workEmail, store.workEmail.trim().toLowerCase());
  assert.equal(stored.businessType, store.businessType);
  assert.equal(stored.whatsapp, store.whatsapp);
  assert.equal(stored.recipientCountRange, null);
  assert.equal(stored.message, null);
  assert.equal(stored.referrer, "https://example.com/catalogo");
  assert.equal(stored.utmSource, "boletin");
  assert.equal(stored.consent, true);

  const companyResponse = await submit({
    ...store,
    audience: "companies",
    whatsapp: "",
    businessType: undefined,
    recipientCountRange: "1–20",
    attribution: { landingPath: "/empresas" },
  }, "192.0.2.2");
  assert.equal(companyResponse.status, 201);
  const { requestId: companyId } = await companyResponse.json();
  const company = await prisma.marketingLead.findUniqueOrThrow({ where: { id: companyId } });
  assert.equal(company.audience, "companies");
  assert.equal(company.whatsapp, null);
  assert.equal(company.businessType, null);
  assert.equal(company.recipientCountRange, "1–20");
  assert.equal(company.landingPath, "/empresas");
});

test("descarta solicitudes sin consentimiento, spam e intentos sobre el límite", async () => {
  const lead = { ...store, workEmail: `blocked-${runId}@example.com` };
  assert.equal((await submit({ ...lead, consent: false }, "192.0.2.3")).status, 422);
  const spam = await submit({ ...lead, website: "bot" }, "192.0.2.3");
  assert.equal(spam.status, 201);
  assert.equal((await spam.json()).persisted, undefined);
  assert.equal(await prisma.marketingLead.count({ where: { workEmail: lead.workEmail } }), 0);

  for (let i = 0; i < 5; i++) {
    assert.equal((await submit(lead, "192.0.2.3")).status, 201);
  }
  assert.equal((await submit(lead, "192.0.2.3")).status, 429);
  assert.equal(await prisma.marketingLead.count({ where: { workEmail: lead.workEmail } }), 5);
});

test("responde 503 si Prisma no puede guardar la solicitud", async () => {
  const lead = { ...store, workEmail: `unavailable-${runId}@example.com` };
  prisma.$use((params, next) => {
    if (params.model === "MarketingLead" && params.action === "create" && params.args.data.workEmail === lead.workEmail) {
      throw new Error("test failure");
    }
    return next(params);
  });
  const response = await submit(lead, "192.0.2.4");
  assert.equal(response.status, 503);
  assert.equal((await response.json()).ok, false);
  assert.equal(await prisma.marketingLead.count({ where: { workEmail: lead.workEmail } }), 0);
});

test("guarda la atribución first/last, la versión de la política y registra el Lead para CAPI solo con consentimiento de marketing", async () => {
  const first = { at: "2027-01-05T10:00:00.000Z", landingPage: "/", utmSource: "meta", utmCampaign: "test", fbclid: "abc", referrer: "https://l.facebook.com" };
  const last = { at: "2027-01-06T09:00:00.000Z", landingPage: "/empresas", utmSource: "linkedin" };
  const eventId = randomUUID();
  const response = await submit({
    ...store,
    workEmail: `attr-${runId}@example.com`,
    eventId,
    attribution: {
      landingPath: "/", utmSource: "meta", utmCampaign: "test", visitorId: randomUUID(), first, last,
      fbp: "fb.1.1767607200000.1234567890", fbc: "fb.1.1767607200000.abc", marketingConsent: true,
    },
  }, "192.0.2.5");
  assert.equal(response.status, 201);
  const { requestId } = await response.json();
  const lead = await prisma.marketingLead.findUniqueOrThrow({ where: { id: requestId }, include: { attribution: true } });
  assert.equal(lead.consentPolicyVersion, "2026-12-04");
  assert.equal(lead.attribution?.segment, "tienda_gamer");
  assert.equal(lead.attribution?.firstSource, "meta");
  assert.equal(lead.attribution?.firstFbclid, "abc");
  assert.equal(lead.attribution?.lastSource, "linkedin");
  assert.equal(lead.attribution?.lastLandingPage, "/empresas");
  assert.equal(lead.attribution?.fbc, "fb.1.1767607200000.abc");
  assert.equal(lead.attribution?.marketingConsent, true);
  const log = await prisma.trackingEventLog.findUniqueOrThrow({ where: { eventId } });
  assert.equal(log.eventName, "lead");
  assert.equal(log.leadId, requestId);

  const noConsentEvent = randomUUID();
  const withoutConsent = await submit({
    ...store,
    workEmail: `attr-nc-${runId}@example.com`,
    eventId: noConsentEvent,
    attribution: { landingPath: "/", first, last: first, fbp: "fb.1.1767607200000.1234567890", marketingConsent: false },
  }, "192.0.2.6");
  const { requestId: plainId } = await withoutConsent.json();
  const plain = await prisma.marketingLead.findUniqueOrThrow({ where: { id: plainId }, include: { attribution: true } });
  assert.equal(plain.attribution?.fbp, null);
  assert.equal(plain.attribution?.marketingConsent, false);
  assert.equal(await prisma.trackingEventLog.count({ where: { eventId: noConsentEvent } }), 0);

  await prisma.trackingEventLog.deleteMany({ where: { eventId } });
  await prisma.marketingAttribution.deleteMany({ where: { id: { in: [lead.attributionId!, plain.attributionId!] } } });
});
