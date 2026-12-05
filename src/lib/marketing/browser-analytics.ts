import {
  analyticsPageLocation, buildFbc, buildFbp, currentTouch, fbclidOf, mergeTouch, parseStoredAttribution,
  publicMarketingPath, readCampaign, referrerOrigin, type LeadAttribution, type StoredAttribution, type Touch,
} from "./attribution";
import type { PublicMeasurementSettings } from "./measurement-settings";

// Claves de la versión anterior (sessionStorage/localStorage): se migran y se borran.
const LEGACY_ATTRIBUTION_KEY = "vercode.marketing.attribution";
const LEGACY_VISITOR_KEY = "vercode.marketing.visitor";

export const ATTRIBUTION_COOKIE = "vc_attr";
export const VISITOR_COOKIE = "vc_vid";
const COOKIE_DAYS = 90;

type Cookiebot = {
  hasResponse: boolean;
  consent: { statistics: boolean; marketing: boolean; method?: string };
  renew: () => void;
};

type Fbq = ((...args: unknown[]) => void) & { callMethod?: (...args: unknown[]) => void; queue?: unknown[]; loaded?: boolean; version?: string; push?: unknown };

declare global {
  interface Window {
    Cookiebot?: Cookiebot;
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: Fbq;
    _fbq?: Fbq;
    _linkedin_data_partner_ids?: string[];
    [key: `ga-disable-${string}`]: boolean | undefined;
  }
}

let settings: PublicMeasurementSettings | null = null;
let documentCookiebotId: string | undefined;
let initialized = false;
let pixelInitialized: string | null = null;

export function setMeasurementSettings(next: PublicMeasurementSettings | null) {
  disableAnalytics();
  // Cookiebot binds its group to the current document. A new group takes effect on reload.
  if (next && documentCookiebotId && documentCookiebotId !== next.cookiebotId) next = null;
  if (next) documentCookiebotId = next.cookiebotId;
  settings = next;
  return settings;
}

function measuredPage() {
  return Boolean(settings) && ["www.vercode.me", "vercode.me"].includes(window.location.hostname) &&
    publicMarketingPath(window.location.pathname) && window.Cookiebot?.hasResponse === true &&
    window.Cookiebot.consent.method === "explicit";
}

/** Estadística: GA4, visitas propias y cookie de atribución vc_attr. */
export function analyticsAllowed() {
  return measuredPage() && window.Cookiebot?.consent.statistics === true;
}

/** Marketing: píxel de Meta, LinkedIn Insight, _fbp/_fbc y Conversions API. */
export function marketingAllowed() {
  return measuredPage() && window.Cookiebot?.consent.marketing === true;
}

// --- cookies first-party ----------------------------------------------------

function readCookie(name: string) {
  const prefix = `${name}=`;
  for (const part of (document.cookie ?? "").split(";")) {
    const entry = part.trim();
    if (entry.startsWith(prefix)) {
      try {
        return decodeURIComponent(entry.slice(prefix.length));
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}

function writeCookie(name: string, value: string, days = COOKIE_DAYS) {
  document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${days * 86400}; Path=/; SameSite=Lax; Secure`;
}

function deleteCookie(name: string) {
  document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax; Secure`;
}

function legacyVisitorId() {
  try {
    return window.localStorage?.getItem(LEGACY_VISITOR_KEY) || undefined;
  } catch {
    return undefined;
  }
}

function dropLegacyStorage() {
  try {
    window.sessionStorage?.removeItem(LEGACY_ATTRIBUTION_KEY);
    window.localStorage?.removeItem(LEGACY_VISITOR_KEY);
  } catch {
    // Storage may be blocked.
  }
}

/** visitor_id anónimo persistente; solo existe con consentimiento de estadística. */
function visitorId() {
  if (!analyticsAllowed()) return undefined;
  const existing = readCookie(VISITOR_COOKIE);
  if (existing && /^[0-9a-f-]{36}$/i.test(existing)) return existing;
  const id = legacyVisitorId() || window.crypto.randomUUID();
  writeCookie(VISITOR_COOKIE, id);
  dropLegacyStorage();
  return id;
}

function touchNow() {
  return currentTouch(new URL(window.location.href), document.referrer, new Date());
}

/** Actualiza vc_attr con la visita actual (first se conserva, last cambia si hay parámetros). */
export function captureAttribution(): StoredAttribution | null {
  if (!analyticsAllowed()) return null;
  const { touch, hasParams } = touchNow();
  const next = mergeTouch(parseStoredAttribution(readCookie(ATTRIBUTION_COOKIE)), touch, hasParams);
  writeCookie(ATTRIBUTION_COOKIE, JSON.stringify(next));
  return next;
}

/** Genera o actualiza _fbp y _fbc (este último desde fbclid) si hay consentimiento de marketing. */
export function captureMetaCookies() {
  if (!marketingAllowed()) return {};
  const now = Date.now();
  let fbp = readCookie("_fbp");
  if (!fbp) {
    fbp = buildFbp(now, Math.floor(1_000_000_000 + Math.random() * 8_999_999_999));
    writeCookie("_fbp", fbp);
  }
  let fbc = readCookie("_fbc");
  const fbclid = touchNow().touch.fbclid;
  if (fbclid && fbclidOf(fbc) !== fbclid) {
    fbc = buildFbc(fbclid, now);
    writeCookie("_fbc", fbc);
  }
  return { fbp, fbc };
}

/** Columnas planas de la solicitud (first-touch), como las guardaba la versión anterior. */
function legacyFields(touch: Touch) {
  const fields = {
    landingPath: touch.landingPage, referrer: touch.referrer, utmSource: touch.utmSource, utmMedium: touch.utmMedium,
    utmCampaign: touch.utmCampaign, utmContent: touch.utmContent, utmTerm: touch.utmTerm,
  };
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined)) as Pick<LeadAttribution, "landingPath">;
}

/**
 * Atribución que viaja con una solicitud. Sin consentimiento solo describe la URL
 * actual (no lee ni escribe cookies) y no incluye identificadores de Meta.
 */
export function leadAttribution(): LeadAttribution {
  const { touch } = touchNow();
  if (!analyticsAllowed()) {
    const marketing = marketingAllowed() ? captureMetaCookies() : {};
    return { ...legacyFields(touch), first: touch, last: touch, ...marketing, marketingConsent: marketingAllowed() };
  }
  const stored = captureAttribution() ?? { v: 1 as const, first: touch, last: touch };
  const marketing = captureMetaCookies();
  return {
    ...legacyFields(stored.first),
    visitorId: visitorId(),
    first: stored.first,
    last: stored.last,
    ...marketing,
    marketingConsent: marketingAllowed(),
  };
}

/** Retiro de consentimiento de estadística: borra atribución y visitor. */
export function clearLeadAttribution() {
  deleteCookie(ATTRIBUTION_COOKIE);
  deleteCookie(VISITOR_COOKIE);
  dropLegacyStorage();
}

/** Retiro de consentimiento de marketing: borra los identificadores de Meta. */
export function clearMarketingIdentifiers() {
  deleteCookie("_fbp");
  deleteCookie("_fbc");
  window.fbq?.("consent", "revoke");
}

// --- GA4 --------------------------------------------------------------------

const denied = {
  analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied",
};

function pageParameters() {
  return {
    page_location: analyticsPageLocation(new URL(window.location.href), window.Cookiebot?.consent.marketing === true),
    page_referrer: referrerOrigin(document.referrer) ?? "",
    page_title: document.title,
  };
}

export function configureAnalytics() {
  const analyticsId = settings?.measurementId;
  if (!analyticsId || !analyticsAllowed()) return false;
  window[`ga-disable-${analyticsId}`] = false;
  if (!initialized) {
    window.dataLayer ??= [];
    window.gtag ??= function () {
      // The Google tag expects the arguments object in its command queue.
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer?.push(arguments);
    };
    window.gtag("consent", "default", denied);
    window.gtag("js", new Date());
    initialized = true;
  }
  const marketing = window.Cookiebot?.consent.marketing ? "granted" : "denied";
  window.gtag?.("consent", "update", { ...denied, analytics_storage: "granted", ad_storage: marketing, ad_user_data: marketing });
  // These also cover automatically collected events such as session_start.
  window.gtag?.("config", analyticsId, {
    ...pageParameters(), send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
  });
  return true;
}

export function disableAnalytics() {
  const analyticsId = settings?.measurementId;
  if (analyticsId) window[`ga-disable-${analyticsId}`] = true;
}

function sendAnalyticsEvent(event: string, params: Record<string, string> = {}) {
  const analyticsId = settings?.measurementId;
  if (!initialized || !analyticsId || !analyticsAllowed() || window[`ga-disable-${analyticsId}`]) return;
  window.gtag?.("event", event, { ...pageParameters(), ...params, send_to: analyticsId });
}

// --- Meta Pixel ---------------------------------------------------------------

/**
 * Prepara la cola de fbq (igual que el snippet oficial) e inicializa el píxel. El
 * script fbevents.js lo carga MarketingAnalytics con next/script. autoConfig apagado:
 * el píxel no recolecta clics ni metadatos de la página por su cuenta.
 */
export function configurePixel() {
  const pixelId = settings?.metaPixelId;
  if (!pixelId || !marketingAllowed()) return false;
  if (!window.fbq) {
    const fbq: Fbq = function (...args: unknown[]) {
      if (fbq.callMethod) fbq.callMethod(...args);
      else fbq.queue?.push(args);
    };
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = "2.0";
    fbq.queue = [];
    window.fbq = fbq;
    window._fbq = fbq;
  }
  window.fbq("consent", "grant");
  if (pixelInitialized !== pixelId) {
    window.fbq("set", "autoConfig", false, pixelId);
    window.fbq("init", pixelId);
    pixelInitialized = pixelId;
  }
  return true;
}

export function configureLinkedIn() {
  const partnerId = settings?.linkedinPartnerId;
  if (!partnerId || !marketingAllowed()) return false;
  window._linkedin_data_partner_ids ??= [];
  if (!window._linkedin_data_partner_ids.includes(partnerId)) window._linkedin_data_partner_ids.push(partnerId);
  return true;
}

function sendPixelEvent(event: string, eventId: string, data: Record<string, string> = {}) {
  if (!pixelInitialized || !marketingAllowed()) return;
  window.fbq?.("track", event, data, { eventID: eventId });
}

// --- eventos ------------------------------------------------------------------

export function newEventId() {
  return window.crypto.randomUUID();
}

export function trackMarketingPage() {
  sendAnalyticsEvent("page_view");
  if (pixelInitialized && marketingAllowed()) window.fbq?.("track", "PageView");
}

export async function recordMarketingPage() {
  if (!analyticsAllowed()) return;

  try {
    const id = visitorId();
    if (!id) return;
    const attribution = captureAttribution();
    const last = attribution?.last;
    const hostname = last?.referrer ? new URL(last.referrer).hostname : "";
    const referrer = /^[a-z0-9.-]+\.[a-z0-9-]+$/i.test(hostname) ? hostname : undefined;
    const current = readCampaign(new URLSearchParams(window.location.search));
    const campaign = current.utmSource || current.utmMedium || current.utmCampaign ? current : last ?? {};
    await fetch("/api/marketing/visits", {
      method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true,
      body: JSON.stringify({
        id: window.crypto.randomUUID(), visitorId: id, page: window.location.pathname,
        source: campaign.utmSource, medium: campaign.utmMedium, campaign: campaign.utmCampaign, referrer,
      }),
    });
  } catch {
    // Blocked storage and failed requests must not affect the public page.
  }
}

/** Solicitud guardada: GA4 generate_lead + Meta Lead con el mismo event_id que la API envía por CAPI. */
export function trackPersistedLead(audience: "stores" | "companies", eventId?: string) {
  try {
    sendAnalyticsEvent("generate_lead", { audience });
    if (eventId) sendPixelEvent("Lead", eventId, { content_category: audience });
  } catch {
    // A third-party analytics error must not change a completed submission.
  }
}

/** Clic en WhatsApp: GA4 whatsapp_click + Meta Contact (deduplicado con CAPI por event_id). */
export function trackWhatsAppClick(placement: string, eventId: string) {
  try {
    sendAnalyticsEvent("whatsapp_click", { placement });
    sendPixelEvent("Contact", eventId, { content_category: placement });
  } catch {
    // Measurement must not interrupt navigation.
  }
}

export function trackOfferAction(event: "offer_click" | "offer_demo_start", offer: string) {
  try {
    sendAnalyticsEvent(event, { offer });
  } catch {
    // Measurement must not interrupt navigation or demos.
  }
}
