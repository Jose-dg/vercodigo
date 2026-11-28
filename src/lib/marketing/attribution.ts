export const CAMPAIGN_FIELDS = {
  utm_source: "utmSource",
  utm_medium: "utmMedium",
  utm_campaign: "utmCampaign",
  utm_content: "utmContent",
} as const;

type Campaign = Partial<Record<(typeof CAMPAIGN_FIELDS)[keyof typeof CAMPAIGN_FIELDS], string>>;
export type LeadAttribution = Campaign & { landingPath: string; referrer?: string };

export function publicMarketingPath(pathname: string) {
  return pathname === "/" || pathname === "/empresas";
}

// Campaign codes used in ad links are identifiers, never free text or contact data.
function campaignCode(value: string | null, max: number) {
  return value && value.length <= max && /^[a-z0-9][a-z0-9_-]*$/i.test(value) ? value : undefined;
}

export function readCampaign(params: URLSearchParams): Campaign {
  const campaign: Campaign = {};
  for (const [key, field] of Object.entries(CAMPAIGN_FIELDS)) {
    const value = campaignCode(params.get(key), key === "utm_source" || key === "utm_medium" ? 120 : 160);
    if (value) campaign[field] = value;
  }
  return campaign;
}

export function referrerOrigin(referrer: string) {
  try {
    const url = new URL(referrer);
    if (url.protocol === "http:" || url.protocol === "https:") return url.origin;
  } catch {
    return undefined;
  }
}

export function analyticsPageLocation(url: URL, marketingConsent: boolean) {
  const sanitized = new URL(url.pathname, url.origin);
  const campaign = readCampaign(url.searchParams);
  for (const [key, field] of Object.entries(CAMPAIGN_FIELDS)) {
    const value = campaign[field];
    if (value) sanitized.searchParams.set(key, value);
  }
  if (marketingConsent) {
    for (const key of ["gclid", "gbraid", "wbraid"]) {
      const value = campaignCode(url.searchParams.get(key), 256);
      if (value) sanitized.searchParams.set(key, value);
    }
  }
  return sanitized.href;
}
