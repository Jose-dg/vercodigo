import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";

test("la medición de visitas y GA4 respetan el consentimiento", async (t) => {
  const analytics = await import("../src/lib/marketing/browser-analytics");
  const stored = new Map<string, string>();
  const local = new Map<string, string>();
  const calls: Record<string, string>[] = [];
  t.mock.method(globalThis, "fetch", async (...[path, options]: Parameters<typeof fetch>) => {
    assert.equal(path, "/api/marketing/visits");
    calls.push(JSON.parse(String(options?.body)));
    return new Response(null, { status: 204 });
  });
  const browser: Pick<Window, "Cookiebot" | "dataLayer"> & {
    location: URL; sessionStorage: Partial<Storage>; localStorage: Partial<Storage>; crypto: { randomUUID: typeof randomUUID };
  } = {
    location: new URL("https://www.vercode.me/?utm_source=instagram&utm_medium=paid_social&utm_campaign=tiendas"),
    Cookiebot: { hasResponse: false, consent: { method: "explicit", statistics: false, marketing: false }, renew: () => {} },
    sessionStorage: {
      getItem: (key) => stored.get(key) ?? null,
      setItem: (key, value) => { stored.set(key, value); },
      removeItem: (key) => { stored.delete(key); },
    },
    localStorage: {
      getItem: (key) => local.get(key) ?? null,
      setItem: (key, value) => { local.set(key, value); },
      removeItem: (key) => { local.delete(key); },
    },
    crypto: { randomUUID },
  };
  Object.defineProperty(globalThis, "window", { value: browser, configurable: true });
  Object.defineProperty(globalThis, "document", { value: { title: "Vercode", referrer: "https://instagram.com/path?email=lead@example.com" }, configurable: true });
  analytics.setMeasurementSettings({ measurementId: "G-TEST123", cookiebotId: "00000000-0000-0000-0000-000000000000" });
  const queue = () => browser.dataLayer ?? [];

  assert.equal(analytics.leadAttribution().utmSource, "instagram");
  assert.equal(stored.size, 0);
  assert.equal(analytics.configureAnalytics(), false);
  analytics.trackPersistedLead("stores");
  assert.equal(queue().length, 0);
  await analytics.recordMarketingPage();
  assert.equal(calls.length, 0);
  assert.equal(local.size, 0);

  assert.ok(browser.Cookiebot);
  browser.Cookiebot.hasResponse = true;
  browser.Cookiebot.consent.statistics = true;
  assert.equal(analytics.configureAnalytics(), true);
  analytics.leadAttribution();
  analytics.trackMarketingPage();
  await analytics.recordMarketingPage();
  browser.location = new URL("https://www.vercode.me/empresas?email=lead@example.com");
  assert.deepEqual(analytics.leadAttribution(), {
    landingPath: "/", referrer: "https://instagram.com", utmSource: "instagram", utmMedium: "paid_social", utmCampaign: "tiendas",
  });
  analytics.trackPersistedLead("companies");
  await analytics.recordMarketingPage();
  assert.equal(calls.length, 2);
  assert.equal(calls[0].visitorId, calls[1].visitorId);
  assert.notEqual(calls[0].id, calls[1].id);
  assert.equal(calls[1].page, "/empresas");
  assert.equal(calls[1].campaign, "tiendas");

  const commands = queue().map((entry) => Array.from(entry as IArguments));
  const conversions = commands.filter((entry) => entry[0] === "event" && entry[1] === "generate_lead");
  assert.deepEqual(conversions, [["event", "generate_lead", {
    audience: "companies", page_location: "https://www.vercode.me/empresas", page_referrer: "https://instagram.com",
    page_title: "Vercode", send_to: "G-TEST123",
  }]]);

  const count = queue().length;
  browser.location = new URL("https://www.vercode.me/admin/solicitudes");
  analytics.trackMarketingPage();
  browser.location = new URL("https://www.vercode.me/");
  browser.Cookiebot.consent.statistics = false;
  analytics.disableAnalytics();
  analytics.clearLeadAttribution();
  analytics.trackPersistedLead("stores");
  await analytics.recordMarketingPage();
  assert.equal(queue().length, count);
  assert.equal(stored.size, 0);
  assert.equal(local.size, 0);
  assert.equal(calls.length, 2);

  browser.Cookiebot.consent.statistics = true;
  analytics.setMeasurementSettings(null);
  assert.equal(analytics.configureAnalytics(), false);
  assert.equal(queue().length, count);
});
