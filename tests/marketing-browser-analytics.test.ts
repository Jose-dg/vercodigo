import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";

/** document.cookie mínimo: guarda name=value y respeta Max-Age=0 como borrado. */
function cookieJar() {
  const jar = new Map<string, string>();
  return {
    jar,
    get cookie() {
      return [...jar].map(([name, value]) => `${name}=${value}`).join("; ");
    },
    set cookie(entry: string) {
      const [pair, ...attributes] = entry.split(";").map((part) => part.trim());
      const [name, ...rest] = pair.split("=");
      if (attributes.some((attribute) => attribute === "Max-Age=0")) jar.delete(name);
      else jar.set(name, rest.join("="));
    },
  };
}

test("la atribución, GA4 y el píxel respetan cada consentimiento", async (t) => {
  const analytics = await import("../src/lib/marketing/browser-analytics");
  const visits: Record<string, string>[] = [];
  t.mock.method(globalThis, "fetch", async (...[path, options]: Parameters<typeof fetch>) => {
    assert.equal(path, "/api/marketing/visits");
    visits.push(JSON.parse(String(options?.body)));
    return new Response(null, { status: 204 });
  });
  const legacyVisitor = randomUUID();
  const local = new Map<string, string>([["vercode.marketing.visitor", legacyVisitor]]);
  const browser: Pick<Window, "Cookiebot" | "dataLayer" | "fbq"> & {
    location: URL; sessionStorage: Partial<Storage>; localStorage: Partial<Storage>; crypto: { randomUUID: typeof randomUUID };
  } = {
    location: new URL("https://www.vercode.me/?utm_source=meta&utm_medium=paid_social&utm_campaign=tiendas&fbclid=IwAR1abc"),
    Cookiebot: { hasResponse: false, consent: { method: "explicit", statistics: false, marketing: false }, renew: () => {} },
    sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    localStorage: {
      getItem: (key) => local.get(key) ?? null,
      setItem: (key, value) => { local.set(key, value); },
      removeItem: (key) => { local.delete(key); },
    },
    crypto: { randomUUID },
  };
  const doc = Object.assign(cookieJar(), { title: "Vercode", referrer: "https://l.facebook.com/path?email=lead@example.com" });
  Object.defineProperty(globalThis, "window", { value: browser, configurable: true });
  Object.defineProperty(globalThis, "document", { value: doc, configurable: true });
  analytics.setMeasurementSettings({ measurementId: "G-TEST123", cookiebotId: "00000000-0000-0000-0000-000000000000", metaPixelId: "123456789012" });
  const queue = () => browser.dataLayer ?? [];

  // Sin respuesta al banner: la solicitud describe la URL, pero no se escribe nada ni se mide.
  const anonymous = analytics.leadAttribution();
  assert.equal(anonymous.utmSource, "meta");
  assert.equal(anonymous.marketingConsent, false);
  assert.equal(anonymous.visitorId, undefined);
  assert.equal(anonymous.fbp, undefined);
  assert.equal(doc.jar.size, 0);
  assert.equal(analytics.configureAnalytics(), false);
  assert.equal(analytics.configurePixel(), false);
  analytics.trackPersistedLead("stores", randomUUID());
  await analytics.recordMarketingPage();
  assert.equal(queue().length, 0);
  assert.equal(browser.fbq, undefined);
  assert.equal(visits.length, 0);

  // Solo estadística: vc_attr y vc_vid (migrando el visitor anterior), sin cookies de Meta.
  assert.ok(browser.Cookiebot);
  browser.Cookiebot.hasResponse = true;
  browser.Cookiebot.consent.statistics = true;
  assert.equal(analytics.configureAnalytics(), true);
  assert.equal(analytics.configurePixel(), false);
  const statistics = analytics.leadAttribution();
  assert.equal(statistics.visitorId, legacyVisitor);
  assert.equal(statistics.first?.utmSource, "meta");
  assert.equal(statistics.first?.fbclid, "IwAR1abc");
  assert.equal(statistics.fbp, undefined);
  assert.ok(doc.jar.has("vc_attr"));
  assert.equal(doc.jar.get("vc_vid"), legacyVisitor);
  assert.equal(doc.jar.has("_fbp"), false);
  assert.equal(local.size, 0);
  analytics.trackMarketingPage();
  await analytics.recordMarketingPage();

  // Navegación interna: first se conserva; una visita con parámetros nuevos cambia last.
  browser.location = new URL("https://www.vercode.me/empresas?email=lead@example.com");
  doc.referrer = "https://www.vercode.me/";
  const internal = analytics.leadAttribution();
  assert.equal(internal.landingPath, "/");
  assert.equal(internal.utmSource, "meta");
  assert.equal(internal.last?.utmSource, "meta");
  browser.location = new URL("https://www.vercode.me/empresas?utm_source=linkedin&utm_campaign=rewards");
  const later = analytics.leadAttribution();
  assert.equal(later.first?.utmSource, "meta");
  assert.equal(later.last?.utmSource, "linkedin");
  assert.equal(later.utmCampaign, "tiendas");
  await analytics.recordMarketingPage();
  assert.equal(visits.length, 2);
  assert.equal(visits[0].visitorId, visits[1].visitorId);
  assert.equal(visits[1].page, "/empresas");
  assert.equal(visits[1].source, "linkedin");

  // Marketing: _fbp/_fbc con formato oficial y Lead del píxel con el event_id compartido.
  browser.location = new URL("https://www.vercode.me/?fbclid=IwAR1abc");
  browser.Cookiebot.consent.marketing = true;
  assert.equal(analytics.configurePixel(), true);
  const marketing = analytics.leadAttribution();
  assert.equal(marketing.marketingConsent, true);
  assert.match(marketing.fbp ?? "", /^fb\.1\.\d{13}\.\d{10}$/);
  assert.match(marketing.fbc ?? "", /^fb\.1\.\d{13}\.IwAR1abc$/);
  const eventId = randomUUID();
  analytics.trackPersistedLead("companies", eventId);
  const pixel = ((browser.fbq as Window["fbq"])?.queue ?? []) as unknown[][];
  assert.deepEqual(pixel.find((entry) => entry[0] === "track" && entry[1] === "Lead"), ["track", "Lead", { content_category: "companies" }, { eventID: eventId }]);
  assert.deepEqual(pixel.find((entry) => entry[0] === "set"), ["set", "autoConfig", false, "123456789012"]);
  const conversions = queue().map((entry) => Array.from(entry as IArguments)).filter((entry) => entry[0] === "event" && entry[1] === "generate_lead");
  assert.deepEqual(conversions, [["event", "generate_lead", {
    audience: "companies", page_location: "https://www.vercode.me/", page_referrer: "https://www.vercode.me",
    page_title: "Vercode", send_to: "G-TEST123",
  }]]);

  // Fuera de las páginas comerciales (p. ej. canje o panel) no se mide nada.
  const before = { ga: queue().length, pixel: pixel.length };
  for (const path of ["/scan/abc123", "/admin/solicitudes"]) {
    browser.location = new URL(`https://www.vercode.me${path}`);
    assert.equal(analytics.analyticsAllowed(), false);
    assert.equal(analytics.marketingAllowed(), false);
    analytics.trackMarketingPage();
    analytics.trackWhatsAppClick("test", randomUUID());
  }
  assert.equal(queue().length, before.ga);
  assert.equal(pixel.length, before.pixel);

  // Retiro de consentimiento: se borran atribución y cookies de Meta.
  browser.location = new URL("https://www.vercode.me/");
  browser.Cookiebot.consent.statistics = false;
  browser.Cookiebot.consent.marketing = false;
  analytics.disableAnalytics();
  analytics.clearLeadAttribution();
  analytics.clearMarketingIdentifiers();
  assert.equal(doc.jar.size, 0);
  analytics.trackPersistedLead("stores", randomUUID());
  await analytics.recordMarketingPage();
  assert.equal(queue().length, before.ga);
  assert.equal(visits.length, 2);

  browser.Cookiebot.consent.statistics = true;
  analytics.setMeasurementSettings(null);
  assert.equal(analytics.configureAnalytics(), false);
});
