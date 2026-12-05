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
let WHATSAPP: typeof import("@/app/api/marketing/whatsapp/route").POST;
before(async () => {
  ({ default: prisma } = await import("@/lib/prisma"));
  ({ POST } = await import("@/app/api/leads/route"));
  ({ POST: WHATSAPP } = await import("@/app/api/marketing/whatsapp/route"));
});
const runId = randomUUID();
const store = {
  form: "store",
  name: " Ana Gómez ",
  storeName: `Tienda ${runId}`,
  whatsapp: "+57 300 000 0000",
  city: " Medellín ",
  storeType: "gamer",
  consent: true,
  attribution: { landingPath: "/tiendas/gamer", referrer: "https://example.com/catalogo?private=1#section", utmSource: " boletin " },
};
const company = {
  form: "company",
  name: "Laura Ríos",
  role: "Bienestar",
  workEmail: ` Rewards-${runId}@EXAMPLE.COM `,
  companyName: "Empresa de prueba",
  employeeRange: "500–999",
  consent: true,
  attribution: { landingPath: "/empresas" },
};

function request(path: string, body: object, ip: string) {
  return new NextRequest(`http://localhost${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Forwarded-For": ip },
    body: JSON.stringify(body),
  });
}
const submit = (body: object, ip: string) => POST(request("/api/leads", body, ip));

const testLeads = { OR: [{ workEmail: { contains: runId } }, { companyName: { contains: runId } }, { message: { contains: runId } }] };
const whatsappLeads: string[] = [];
after(async () => {
  try {
    await prisma.marketingLead.deleteMany({ where: { OR: [...testLeads.OR, { id: { in: whatsappLeads } }] } });
  } finally {
    await prisma.$disconnect();
  }
});

test("guarda el formulario de tiendas (4 campos), el de empresas y la descarga del calendario", async () => {
  const storeResponse = await submit(store, "192.0.2.1");
  assert.equal(storeResponse.status, 201);
  const { requestId: storeId, persisted } = await storeResponse.json();
  assert.equal(persisted, true);
  const stored = await prisma.marketingLead.findUniqueOrThrow({ where: { id: storeId } });
  assert.equal(stored.audience, "stores");
  assert.equal(stored.channel, "form");
  assert.equal(stored.name, "Ana Gómez");
  assert.equal(stored.companyName, store.storeName);
  assert.equal(stored.city, "Medellín");
  assert.equal(stored.businessType, "Tienda de videojuegos");
  assert.equal(stored.whatsapp, store.whatsapp);
  assert.equal(stored.workEmail, null);
  assert.equal(stored.role, null);
  assert.equal(stored.referrer, "https://example.com/catalogo");
  assert.equal(stored.utmSource, "boletin");
  assert.equal(stored.consent, true);

  const companyResponse = await submit(company, "192.0.2.2");
  assert.equal(companyResponse.status, 201);
  const { requestId: companyId } = await companyResponse.json();
  const saved = await prisma.marketingLead.findUniqueOrThrow({ where: { id: companyId } });
  assert.equal(saved.audience, "companies");
  assert.equal(saved.workEmail, company.workEmail.trim().toLowerCase());
  assert.equal(saved.role, "Bienestar");
  assert.equal(saved.recipientCountRange, "500–999");
  assert.equal(saved.whatsapp, null);
  assert.equal(saved.landingPath, "/empresas");

  const resourceResponse = await submit({
    form: "resource", name: "Laura Ríos", workEmail: `calendar-${runId}@example.com`, companyName: "Empresa", consent: true,
    attribution: { landingPath: "/empresas" },
  }, "192.0.2.2");
  assert.equal(resourceResponse.status, 201);
  const resource = await prisma.marketingLead.findUniqueOrThrow({ where: { id: (await resourceResponse.json()).requestId } });
  assert.equal(resource.channel, "resource");
  assert.equal(resource.audience, "companies");
});

test("rechaza campos de más, rangos inventados y formularios incompletos", async () => {
  assert.equal((await submit({ ...store, role: "Dueña" }, "192.0.2.7")).status, 422);
  assert.equal((await submit({ ...company, employeeRange: "1–20" }, "192.0.2.7")).status, 422);
  const missing = await submit({ ...store, city: "" }, "192.0.2.7");
  assert.equal(missing.status, 422);
  assert.ok((await missing.json()).fieldErrors.city);
});

test("descarta solicitudes sin consentimiento, spam e intentos sobre el límite", async () => {
  const lead = { ...company, workEmail: `blocked-${runId}@example.com` };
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
  const lead = { ...company, workEmail: `unavailable-${runId}@example.com` };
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
  const first = { at: "2027-01-05T10:00:00.000Z", landingPage: "/tiendas/gamer", utmSource: "meta", utmCampaign: "test", fbclid: "abc", referrer: "https://l.facebook.com" };
  const last = { at: "2027-01-06T09:00:00.000Z", landingPage: "/empresas", utmSource: "linkedin" };
  const eventId = randomUUID();
  const response = await submit({
    ...store,
    storeName: `Atribución ${runId}`,
    whatsapp: "+57 300 000 0001",
    eventId,
    attribution: {
      landingPath: "/tiendas/gamer", utmSource: "meta", utmCampaign: "test", visitorId: randomUUID(), first, last,
      fbp: "fb.1.1767607200000.1234567890", fbc: "fb.1.1767607200000.abc", marketingConsent: true,
    },
  }, "192.0.2.5");
  assert.equal(response.status, 201);
  const { requestId } = await response.json();
  const lead = await prisma.marketingLead.findUniqueOrThrow({ where: { id: requestId }, include: { attribution: true } });
  assert.equal(lead.consentPolicyVersion, "2026-12-05");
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
    storeName: `Sin consentimiento ${runId}`,
    whatsapp: "+57 300 000 0002",
    eventId: noConsentEvent,
    attribution: { landingPath: "/tiendas/gamer", first, last: first, fbp: "fb.1.1767607200000.1234567890", marketingConsent: false },
  }, "192.0.2.6");
  const { requestId: plainId } = await withoutConsent.json();
  const plain = await prisma.marketingLead.findUniqueOrThrow({ where: { id: plainId }, include: { attribution: true } });
  assert.equal(plain.attribution?.fbp, null);
  assert.equal(plain.attribution?.marketingConsent, false);
  assert.equal(await prisma.trackingEventLog.count({ where: { eventId: noConsentEvent } }), 0);

  await prisma.trackingEventLog.deleteMany({ where: { eventId } });
  await prisma.marketingAttribution.deleteMany({ where: { id: { in: [lead.attributionId!, plain.attributionId!] } } });
});

test("el clic en WhatsApp crea un lead sin datos de contacto con un ref único y su atribución", async () => {
  const first = { at: "2027-01-05T10:00:00.000Z", landingPage: "/tiendas/tecnologia", utmSource: "meta", utmCampaign: "tec" };
  const eventId = randomUUID();
  const response = await WHATSAPP(request("/api/marketing/whatsapp", {
    eventId, placement: "tecnologia_hero", audience: "stores", storeType: "tecnologia",
    attribution: { landingPath: "/tiendas/tecnologia", utmSource: "meta", first, last: first, marketingConsent: false },
  }, "192.0.2.8"));
  assert.equal(response.status, 201);
  const { refCode } = await response.json();
  assert.match(refCode, /^[2-9A-HJKMNP-Z]{4}$/);
  const lead = await prisma.marketingLead.findUniqueOrThrow({ where: { refCode }, include: { attribution: true } });
  whatsappLeads.push(lead.id);
  assert.equal(lead.channel, "whatsapp");
  assert.equal(lead.consent, false);
  assert.equal(lead.name, null);
  assert.equal(lead.workEmail, null);
  assert.equal(lead.businessType, "Tienda de tecnología");
  assert.equal(lead.attribution?.segment, "tienda_tecnologia");
  assert.equal(lead.attribution?.firstCampaign, "tec");
  // Sin consentimiento de marketing no se registra Contact para CAPI.
  assert.equal(await prisma.trackingEventLog.count({ where: { eventId } }), 0);

  const second = await WHATSAPP(request("/api/marketing/whatsapp", {
    eventId: randomUUID(), placement: "empresas_closing", audience: "companies", attribution: { landingPath: "/empresas" },
  }, "192.0.2.8"));
  const other = await second.json();
  assert.notEqual(other.refCode, refCode);
  whatsappLeads.push((await prisma.marketingLead.findUniqueOrThrow({ where: { refCode: other.refCode } })).id);

  const invalid = await WHATSAPP(request("/api/marketing/whatsapp", { eventId, placement: "Hero!", audience: "stores", attribution: {} }, "192.0.2.8"));
  assert.equal(invalid.status, 422);
  await prisma.marketingAttribution.deleteMany({ where: { id: lead.attributionId! } });
});
