import assert from "node:assert/strict";
import test from "node:test";

import {
  analyticsPageLocation, buildFbc, buildFbp, currentTouch, fbclidOf, mergeTouch, parseStoredAttribution,
  publicMarketingPath, readCampaign, readClickIds, referrerOrigin,
} from "../src/lib/marketing/attribution.ts";

test("conserva solo los códigos de campaña admitidos y separa los identificadores de clic", () => {
  const params = new URLSearchParams({
    utm_source: "facebook", utm_medium: "paid_social", utm_campaign: "vuelta-a-clases", utm_content: "video_1",
    utm_term: "psn_usa", email: "ana@example.com", fbclid: "IwAR1abc_DEF-2", gclid: "Cj0K_x", li_fat_id: "8f1c2d3e-aaaa-bbbb-cccc-1234567890ab",
  });
  assert.deepEqual(readCampaign(params), {
    utmSource: "facebook", utmMedium: "paid_social", utmCampaign: "vuelta-a-clases", utmContent: "video_1", utmTerm: "psn_usa",
  });
  assert.deepEqual(readClickIds(params), { fbclid: "IwAR1abc_DEF-2", gclid: "Cj0K_x", liFatId: "8f1c2d3e-aaaa-bbbb-cccc-1234567890ab" });
  assert.deepEqual(readCampaign(new URLSearchParams({ utm_source: "ana@example.com", utm_campaign: "a".repeat(161), utm_term: "texto libre" })), {});
});

test("la URL de GA4 excluye el fragmento, parámetros privados y clics sin consentimiento de marketing", () => {
  const url = new URL("https://www.vercode.me/?utm_source=google&gclid=abc_123&email=ana@example.com#solicitar-cuenta");
  assert.equal(analyticsPageLocation(url, false), "https://www.vercode.me/?utm_source=google");
  assert.equal(analyticsPageLocation(url, true), "https://www.vercode.me/?utm_source=google&gclid=abc_123");
  assert.equal(referrerOrigin("https://example.com/private?email=ana@example.com"), "https://example.com");
  assert.equal(referrerOrigin("javascript:alert(1)"), undefined);
});

test("delimita la medición a las páginas comerciales; la revelación de códigos nunca se mide", () => {
  assert.equal(publicMarketingPath("/"), true);
  assert.equal(publicMarketingPath("/empresas"), true);
  assert.equal(publicMarketingPath("/tiendas/gamer"), true);
  assert.equal(publicMarketingPath("/tiendas/tecnologia"), true);
  for (const path of ["/scan/example", "/scan", "/admin/solicitudes", "/login", "/overview", "/codes", "/privacidad", "/guias/psn", "/_brand", "/tiendas", "/tiendas/otra"]) {
    assert.equal(publicMarketingPath(path), false, path);
  }
});

test("first-touch no se sobrescribe y last-touch cambia solo con parámetros", () => {
  const meta = currentTouch(new URL("https://www.vercode.me/?utm_source=meta&utm_campaign=test&fbclid=abc"), "https://l.facebook.com/x?y=1", new Date("2027-01-05T10:00:00Z"));
  assert.equal(meta.hasParams, true);
  assert.deepEqual(meta.touch, {
    at: "2027-01-05T10:00:00.000Z", landingPage: "/", utmSource: "meta", utmCampaign: "test", fbclid: "abc", referrer: "https://l.facebook.com",
  });
  const first = mergeTouch(null, meta.touch, meta.hasParams);
  assert.deepEqual(first.first, meta.touch);
  assert.deepEqual(first.last, meta.touch);

  const internal = currentTouch(new URL("https://www.vercode.me/empresas"), "https://www.vercode.me/", new Date("2027-01-05T10:01:00Z"));
  assert.equal(internal.hasParams, false);
  assert.equal(internal.touch.referrer, undefined);
  assert.equal(mergeTouch(first, internal.touch, internal.hasParams), first);

  const linkedin = currentTouch(new URL("https://www.vercode.me/empresas?utm_source=linkedin&li_fat_id=xyz"), "", new Date("2027-01-06T09:00:00Z"));
  const second = mergeTouch(first, linkedin.touch, linkedin.hasParams);
  assert.deepEqual(second.first, meta.touch);
  assert.equal(second.last.utmSource, "linkedin");
  assert.equal(second.last.liFatId, "xyz");
});

test("la cookie vc_attr se valida al leerla", () => {
  const touch = { at: "2027-01-05T10:00:00.000Z", landingPage: "/", utmSource: "meta" };
  assert.deepEqual(parseStoredAttribution(JSON.stringify({ v: 1, first: touch, last: touch })), { v: 1, first: touch, last: touch });
  assert.equal(parseStoredAttribution("no-json"), null);
  assert.equal(parseStoredAttribution(JSON.stringify({ v: 1, first: { ...touch, email: "a@b.co" }, last: touch })), null);
  assert.equal(parseStoredAttribution(JSON.stringify({ v: 2, first: touch, last: touch })), null);
});

test("_fbc y _fbp usan el formato oficial de Meta", () => {
  assert.equal(buildFbc("IwAR1abc", 1767607200000), "fb.1.1767607200000.IwAR1abc");
  assert.equal(buildFbp(1767607200000, 1234567890), "fb.1.1767607200000.1234567890");
  assert.equal(fbclidOf("fb.1.1767607200000.IwAR1abc"), "IwAR1abc");
  assert.equal(fbclidOf(undefined), undefined);
});
