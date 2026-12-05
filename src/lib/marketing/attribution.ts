export const CAMPAIGN_FIELDS = {
  utm_source: "utmSource",
  utm_medium: "utmMedium",
  utm_campaign: "utmCampaign",
  utm_content: "utmContent",
  utm_term: "utmTerm",
} as const;

export const CLICK_ID_FIELDS = {
  fbclid: "fbclid",
  gclid: "gclid",
  li_fat_id: "liFatId",
} as const;

type Campaign = Partial<Record<(typeof CAMPAIGN_FIELDS)[keyof typeof CAMPAIGN_FIELDS], string>>;
type ClickIds = Partial<Record<(typeof CLICK_ID_FIELDS)[keyof typeof CLICK_ID_FIELDS], string>>;

/** Una visita con su campaña. `at` en ISO-8601. */
export type Touch = Campaign & ClickIds & { at: string; landingPage: string; referrer?: string };
/** Contenido de la cookie vc_attr: first nunca se sobrescribe; last es la última visita con parámetros. */
export type StoredAttribution = { v: 1; first: Touch; last: Touch };

/** Lo que el formulario envía con cada solicitud. */
export type LeadAttribution = Campaign & {
  landingPath: string;
  referrer?: string;
  visitorId?: string;
  first?: Touch;
  last?: Touch;
  fbp?: string;
  fbc?: string;
  marketingConsent?: boolean;
};

/**
 * Lista de rutas donde puede correr medición. Es una lista de permitidas, no de
 * excluidas: una ruta nueva (p. ej. la revelación /scan/<código>) queda fuera hasta
 * que alguien la agregue aquí a propósito. Los códigos son dinero.
 */
const MARKETING_PATHS = new Set(["/", "/empresas", "/tiendas/gamer", "/tiendas/tecnologia"]);

export function publicMarketingPath(pathname: string) {
  return MARKETING_PATHS.has(pathname);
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

export function readClickIds(params: URLSearchParams): ClickIds {
  const ids: ClickIds = {};
  for (const [key, field] of Object.entries(CLICK_ID_FIELDS)) {
    const value = campaignCode(params.get(key), 512);
    if (value) ids[field] = value;
  }
  return ids;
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

/** La visita actual. hasParams indica si trae campaña o identificador de clic. */
export function currentTouch(url: URL, referrer: string, now: Date): { touch: Touch; hasParams: boolean } {
  const campaign = readCampaign(url.searchParams);
  const clickIds = readClickIds(url.searchParams);
  const ref = referrerOrigin(referrer);
  // La navegación interna no es una fuente: no cuenta como referrer.
  const externalRef = ref && ref !== url.origin ? ref : undefined;
  const touch: Touch = { at: now.toISOString(), landingPage: url.pathname, ...campaign, ...clickIds };
  if (externalRef) touch.referrer = externalRef;
  return { touch, hasParams: Object.keys(campaign).length + Object.keys(clickIds).length > 0 };
}

export function mergeTouch(previous: StoredAttribution | null, current: Touch, hasParams: boolean): StoredAttribution {
  if (!previous) return { v: 1, first: current, last: current };
  if (!hasParams) return previous;
  return { v: 1, first: previous.first, last: current };
}

const TOUCH_KEYS = new Set<string>(["at", "landingPage", "referrer", ...Object.values(CAMPAIGN_FIELDS), ...Object.values(CLICK_ID_FIELDS)]);

function validTouch(value: unknown): value is Touch {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return typeof record.at === "string" && typeof record.landingPage === "string" &&
    Object.entries(record).every(([key, field]) => TOUCH_KEYS.has(key) && typeof field === "string" && field.length <= 512);
}

/** Lee la cookie vc_attr; cualquier contenido inesperado se descarta. */
export function parseStoredAttribution(raw: string | undefined): StoredAttribution | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<StoredAttribution>;
    return value.v === 1 && validTouch(value.first) && validTouch(value.last)
      ? { v: 1, first: value.first, last: value.last }
      : null;
  } catch {
    return null;
  }
}

/** Formato oficial de Meta para _fbc: fb.<subdominio>.<creación ms>.<fbclid>. */
export function buildFbc(fbclid: string, nowMs: number) {
  return `fb.1.${nowMs}.${fbclid}`;
}

/** Formato oficial de Meta para _fbp: fb.<subdominio>.<creación ms>.<aleatorio>. */
export function buildFbp(nowMs: number, random: number) {
  return `fb.1.${nowMs}.${random}`;
}

/** fbclid que contiene un _fbc ya guardado. */
export function fbclidOf(fbc: string | undefined) {
  return fbc?.split(".").slice(3).join(".") || undefined;
}
