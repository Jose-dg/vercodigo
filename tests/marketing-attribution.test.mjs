import assert from "node:assert/strict";
import test from "node:test";

import { analyticsPageLocation, publicMarketingPath, readCampaign, referrerOrigin } from "../src/lib/marketing/attribution.ts";

test("solo conserva los cuatro códigos de campaña admitidos", () => {
  const params = new URLSearchParams({
    utm_source: "facebook", utm_medium: "paid_social", utm_campaign: "vuelta-a-clases", utm_content: "video_1",
    email: "ana@example.com", utm_term: "texto", fbclid: "click-id",
  });
  assert.deepEqual(readCampaign(params), {
    utmSource: "facebook", utmMedium: "paid_social", utmCampaign: "vuelta-a-clases", utmContent: "video_1",
  });
  assert.deepEqual(readCampaign(new URLSearchParams({ utm_source: "ana@example.com", utm_campaign: "a".repeat(161) })), {});
});

test("la URL de GA4 excluye el fragmento, parámetros privados y clics sin consentimiento de marketing", () => {
  const url = new URL("https://www.vercode.me/?utm_source=google&gclid=abc_123&email=ana@example.com#solicitar-cuenta");
  assert.equal(analyticsPageLocation(url, false), "https://www.vercode.me/?utm_source=google");
  assert.equal(analyticsPageLocation(url, true), "https://www.vercode.me/?utm_source=google&gclid=abc_123");
  assert.equal(referrerOrigin("https://example.com/private?email=ana@example.com"), "https://example.com");
  assert.equal(referrerOrigin("javascript:alert(1)"), undefined);
});

test("delimita la medición a las páginas comerciales", () => {
  assert.equal(publicMarketingPath("/"), true);
  assert.equal(publicMarketingPath("/empresas"), true);
  assert.equal(publicMarketingPath("/admin/solicitudes"), false);
  assert.equal(publicMarketingPath("/scan/example"), false);
});
