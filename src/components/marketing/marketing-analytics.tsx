"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import {
  analyticsAllowed, clearLeadAttribution, configureAnalytics, disableAnalytics,
  leadAttribution, recordMarketingPage, setMeasurementSettings, trackMarketingPage,
} from "@/lib/marketing/browser-analytics";
import type { PublicMeasurementSettings } from "@/lib/marketing/measurement-settings";

const consentEvents = ["CookiebotOnConsentReady", "CookiebotOnAccept", "CookiebotOnDecline"];

export function MarketingAnalytics() {
  const pathname = usePathname();
  const tracked = useRef<string | null>(null);
  const [settings, setSettings] = useState<PublicMeasurementSettings | null>(null);
  const [loadGoogle, setLoadGoogle] = useState<string | null>(null);
  const [consentReady, setConsentReady] = useState(false);

  useEffect(() => {
    if (!["www.vercode.me", "vercode.me"].includes(window.location.hostname)) return;
    const request = new AbortController();
    let activeSettings: PublicMeasurementSettings | null = null;
    function syncConsent() {
      if (!activeSettings) return;
      setConsentReady(Boolean(window.Cookiebot));
      if (!analyticsAllowed()) {
        disableAnalytics();
        setLoadGoogle(null);
        if (window.Cookiebot?.hasResponse) clearLeadAttribution();
        return;
      }
      if (configureAnalytics()) {
        setLoadGoogle(activeSettings.measurementId);
        leadAttribution();
        if (tracked.current !== pathname) {
          tracked.current = pathname;
          void recordMarketingPage();
          trackMarketingPage();
        }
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
      {consentReady && <button type="button" className="text-left underline-offset-4 hover:underline" onClick={() => window.Cookiebot?.renew()}>Preferencias de cookies</button>}
    </>
  );
}
