import { analyticsPageLocation, publicMarketingPath, readCampaign, referrerOrigin, type LeadAttribution } from "./attribution";
import type { PublicMeasurementSettings } from "./measurement-settings";

const ATTRIBUTION_KEY = "vercode.marketing.attribution";
const VISITOR_KEY = "vercode.marketing.visitor";

type Cookiebot = {
  hasResponse: boolean;
  consent: { statistics: boolean; marketing: boolean; method?: string };
  renew: () => void;
};

declare global {
  interface Window {
    Cookiebot?: Cookiebot;
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    [key: `ga-disable-${string}`]: boolean | undefined;
  }
}

let settings: PublicMeasurementSettings | null = null;
let documentCookiebotId: string | undefined;
let initialized = false;

export function setMeasurementSettings(next: PublicMeasurementSettings | null) {
  disableAnalytics();
  // Cookiebot binds its group to the current document. A new group takes effect on reload.
  if (next && documentCookiebotId && documentCookiebotId !== next.cookiebotId) next = null;
  if (next) documentCookiebotId = next.cookiebotId;
  settings = next;
  return settings;
}

export function analyticsAllowed() {
  return Boolean(settings) && ["www.vercode.me", "vercode.me"].includes(window.location.hostname) &&
    publicMarketingPath(window.location.pathname) && window.Cookiebot?.hasResponse === true &&
    window.Cookiebot.consent.method === "explicit" && window.Cookiebot.consent.statistics === true;
}

function currentAttribution(): LeadAttribution {
  return {
    landingPath: window.location.pathname,
    referrer: referrerOrigin(document.referrer),
    ...readCampaign(new URLSearchParams(window.location.search)),
  };
}

export function leadAttribution(): LeadAttribution {
  const current = currentAttribution();
  if (!analyticsAllowed()) return current;

  try {
    const saved = window.sessionStorage.getItem(ATTRIBUTION_KEY);
    if (saved && !(current.utmSource || current.utmMedium || current.utmCampaign || current.utmContent)) {
      return JSON.parse(saved) as LeadAttribution;
    }
    window.sessionStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(current));
  } catch {
    // A browser can disable session storage. The current URL still provides attribution.
  }
  return current;
}

export function clearLeadAttribution() {
  try {
    window.sessionStorage.removeItem(ATTRIBUTION_KEY);
    window.localStorage?.removeItem(VISITOR_KEY);
  } catch {
    // Storage may be blocked.
  }
}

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

export function trackMarketingPage() {
  sendAnalyticsEvent("page_view");
}

export async function recordMarketingPage() {
  if (!analyticsAllowed()) return;

  try {
    const existing = window.localStorage.getItem(VISITOR_KEY);
    const visitorId = existing || window.crypto.randomUUID();
    if (!existing) window.localStorage.setItem(VISITOR_KEY, visitorId);
    const attribution = leadAttribution();
    const hostname = attribution.referrer ? new URL(attribution.referrer).hostname : "";
    const referrer = /^[a-z0-9.-]+\.[a-z0-9-]+$/i.test(hostname) ? hostname : undefined;
    await fetch("/api/marketing/visits", {
      method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true,
      body: JSON.stringify({
        id: window.crypto.randomUUID(), visitorId, page: window.location.pathname,
        source: attribution.utmSource, medium: attribution.utmMedium, campaign: attribution.utmCampaign, referrer,
      }),
    });
  } catch {
    // Blocked storage and failed requests must not affect the public page.
  }
}

export function trackPersistedLead(audience: "stores" | "companies") {
  try {
    sendAnalyticsEvent("generate_lead", { audience });
  } catch {
    // A third-party analytics error must not change a completed submission.
  }
}

export function trackOfferAction(event: "offer_click" | "offer_demo_start", offer: string) {
  try {
    sendAnalyticsEvent(event, { offer });
  } catch {
    // Measurement must not interrupt navigation or demos.
  }
}
