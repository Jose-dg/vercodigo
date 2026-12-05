import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";

import {
  GRAPH_API_VERSION, buildCapiPayload, conversionValue, hasUserIdentifier, normalizeEmail, normalizePhone, postToMeta, sendWithRetry,
} from "../src/lib/tracking/meta-capi.ts";

const sha = (value) => createHash("sha256").update(value).digest("hex");

test("normaliza correo y teléfono como pide Meta (Colombia por defecto)", () => {
  assert.equal(normalizeEmail("  Ana.Perez@Empresa.CO "), "ana.perez@empresa.co");
  assert.equal(normalizeEmail("no-es-correo"), undefined);
  assert.equal(normalizePhone("300 123 4567"), "573001234567");
  assert.equal(normalizePhone("+57 (300) 123-4567"), "573001234567");
  assert.equal(normalizePhone("573001234567"), "573001234567");
  assert.equal(normalizePhone("+1 305 555 0100"), "13055550100");
  assert.equal(normalizePhone("12345"), undefined);
});

test("el payload hashea datos personales y lleva event_id, action_source y test_event_code", () => {
  const payload = buildCapiPayload({
    eventName: "lead", eventId: "6b1d4c1e-0000-4000-8000-000000000001", eventTime: new Date("2027-01-05T10:00:00Z"),
    actionSource: "website", eventSourceUrl: "https://vercode.me/",
    user: { email: "Ana@Empresa.co", phone: "3001234567", fbp: "fb.1.1.2", fbc: "fb.1.1.abc", ip: "1.2.3.4", userAgent: "UA" },
    customData: { content_category: "stores" },
  }, "TEST123");
  assert.equal(payload.test_event_code, "TEST123");
  const [event] = payload.data;
  assert.equal(event.event_name, "Lead");
  assert.equal(event.event_id, "6b1d4c1e-0000-4000-8000-000000000001");
  assert.equal(event.event_time, 1799143200);
  assert.equal(event.action_source, "website");
  assert.deepEqual(event.user_data, {
    em: [sha("ana@empresa.co")], ph: [sha("573001234567")], fbp: "fb.1.1.2", fbc: "fb.1.1.abc", client_ip_address: "1.2.3.4", client_user_agent: "UA",
  });
  assert.ok(!JSON.stringify(payload).includes("ana@empresa.co"));
  assert.equal(hasUserIdentifier(payload), true);
});

test("los eventos de backend usan nombres estándar y system_generated", () => {
  const names = { whatsapp_click: "Contact", reunion_agendada: "Schedule", cuenta_aprobada: "CompleteRegistration", primera_recarga: "primera_recarga", primera_compra: "Purchase" };
  for (const [eventName, metaName] of Object.entries(names)) {
    const payload = buildCapiPayload({ eventName, eventId: `${eventName}:c1`, eventTime: new Date(), actionSource: "system_generated", user: {} });
    assert.equal(payload.data[0].event_name, metaName);
    assert.equal(payload.data[0].action_source, "system_generated");
    assert.equal("test_event_code" in payload, false);
    assert.equal(hasUserIdentifier(payload), false);
  }
});

test("el valor de conversión usa utilidad estimada o monto", () => {
  assert.equal(conversionValue(1_000_000, "margin", 0.075), 75_000);
  assert.equal(conversionValue(1_000_000, "revenue", 0.075), 1_000_000);
  assert.equal(conversionValue(33.33, "margin", 0.075), 2.5);
});

test("el envío va a la versión vigente de Graph con el token en el cuerpo", async () => {
  let call;
  const fakeFetch = async (url, init) => { call = { url, init }; return new Response('{"events_received":1}', { status: 200 }); };
  const result = await postToMeta("123456", "secret-token", buildCapiPayload({ eventName: "lead", eventId: "e", eventTime: new Date(), actionSource: "website", user: { fbp: "fb.1.1.2" } }), fakeFetch);
  assert.equal(result.ok, true);
  assert.equal(call.url, `https://graph.facebook.com/${GRAPH_API_VERSION}/123456/events`);
  assert.ok(!call.url.includes("secret-token"));
  assert.equal(JSON.parse(call.init.body).access_token, "secret-token");
});

test("reintenta con backoff fallas transitorias y nunca lanza", async () => {
  const sleeps = [];
  const sleep = async (ms) => { sleeps.push(ms); };
  let calls = 0;
  const flaky = await sendWithRetry(async () => { calls += 1; if (calls < 3) throw new Error("ECONNRESET"); return { ok: true, status: 200, body: "{}" }; }, sleep);
  assert.equal(flaky.ok, true);
  assert.equal(flaky.attempts, 3);
  assert.deepEqual(sleeps, [1000, 4000]);

  const down = await sendWithRetry(async () => ({ ok: false, status: 503, body: "down" }), sleep);
  assert.equal(down.ok, false);
  assert.equal(down.attempts, 3);

  const rejected = await sendWithRetry(async () => ({ ok: false, status: 400, body: "invalid" }), sleep);
  assert.equal(rejected.attempts, 1);
});
