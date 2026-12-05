"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import {
  analyticsAllowed, captureAttribution, captureMetaCookies, clearLeadAttribution, clearMarketingIdentifiers,
  configureAnalytics, configureLinkedIn, configurePixel, disableAnalytics, marketingAllowed, recordMarketingPage,
  setMeasurementSettings, trackMarketingPage,
} from "@/lib/marketing/browser-analytics";
import type { PublicMeasurementSettings } from "@/lib/marketing/measurement-settings";

const consentEvents = ["CookiebotOnConsentReady", "CookiebotOnAccept", "CookiebotOnDecline"];

export function MarketingAnalytics() {
  const pathname = usePathname();
  const tracked = useRef<string | null>(null);
  const [settings, setSettings] = useState<PublicMeasurementSettings | null>(null);
  const [loadGoogle, setLoadGoogle] = useState<string | null>(null);
  const [loadPixel, setLoadPixel] = useState(false);
  const [loadLinkedIn, setLoadLinkedIn] = useState(false);
  const [consentReady, setConsentReady] = useState(false);

  useEffect(() => {
    if (!["www.vercode.me", "vercode.me"].includes(window.location.hostname)) return;
    const request = new AbortController();
    let activeSettings: PublicMeasurementSettings | null = null;
    function syncConsent() {
      if (!activeSettings) return;
      setConsentReady(Boolean(window.Cookiebot));
      const answered = Boolean(window.Cookiebot?.hasResponse);
      // Marketing: píxel de Meta, LinkedIn Insight y cookies _fbp/_fbc.
      if (marketingAllowed()) {
        captureMetaCookies();
        setLoadPixel(configurePixel());
        setLoadLinkedIn(configureLinkedIn());
      } else {
        setLoadPixel(false);
        setLoadLinkedIn(false);
        if (answered) clearMarketingIdentifiers();
      }
      // Estadística: GA4, visitas propias y cookie de atribución.
      if (!analyticsAllowed()) {
        disableAnalytics();
        setLoadGoogle(null);
        if (answered) clearLeadAttribution();
      } else if (configureAnalytics()) {
        setLoadGoogle(activeSettings.measurementId);
        captureAttribution();
      }
      if ((analyticsAllowed() || marketingAllowed()) && tracked.current !== pathname) {
        tracked.current = pathname;
        void recordMarketingPage();
        trackMarketingPage();
      }
    }
    for (const event of consentEvents) window.addEventListener(event, syncConsent);
    void fetch("/api/marketing/measurement", { cache: "no-store", signal: request.signal })
      .then(async (response) => response.ok ? await response.json() as PublicMeasurementSettings | null : null)
      .catch(() => null)
      .then((config) => {
        if (request.signal.aborted) return;
        activeSettings = setMeasurementSettings(config);
        setSettings(activeSettings);
        syncConsent();
      });
    return () => {
      request.abort();
      disableAnalytics();
      for (const event of consentEvents) window.removeEventListener(event, syncConsent);
    };
  }, [pathname]);

  if (!settings) return null;
  return (
    <>
      <Script id="Cookiebot" src="https://consent.cookiebot.com/uc.js" data-cbid={settings.cookiebotId} data-culture="ES" data-consentmode="disabled" />
      {loadGoogle === settings.measurementId && <Script id={`vercode-ga4-${loadGoogle}`} src={`https://www.googletagmanager.com/gtag/js?id=${loadGoogle}`} />}
      {loadPixel && <Script id="vercode-meta-pixel" src="https://connect.facebook.net/en_US/fbevents.js" />}
      {loadLinkedIn && <Script id="vercode-linkedin-insight" src="https://snap.licdn.com/li.lms-analytics/insight.min.js" />}
      {consentReady && <button type="button" className="text-left underline-offset-4 hover:underline" onClick={() => window.Cookiebot?.renew()}>Preferencias de cookies</button>}
    </>
  );
}
