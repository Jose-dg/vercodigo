import { createHash } from "node:crypto";

/**
 * Meta Conversions API. Módulo sin dependencias de la app (base, Next) para que la
 * lógica se pruebe con node --test. El envío real lo orquesta track-event.ts.
 *
 * Versión verificada en el changelog oficial (v26.0, 29-jul-2026). Al actualizarla,
 * revisar https://developers.facebook.com/docs/graph-api/changelog
 */
export const GRAPH_API_VERSION = "v26.0";

/** Nombres internos (dataLayer / log) → evento de Meta. */
export const META_EVENT_NAMES = {
  lead: "Lead",
  whatsapp_click: "Contact",
  reunion_agendada: "Schedule",
  cuenta_aprobada: "CompleteRegistration",
  primera_recarga: "primera_recarga",
  primera_compra: "Purchase",
} as const;

export type TrackingEventName = keyof typeof META_EVENT_NAMES;
export type ActionSource = "website" | "system_generated";

export type TrackingUser = {
  email?: string | null;
  phone?: string | null;
  fbp?: string | null;
  fbc?: string | null;
  ip?: string | null;
  userAgent?: string | null;
};

export type CapiEventInput = {
  eventName: TrackingEventName;
  eventId: string;
  eventTime: Date;
  actionSource: ActionSource;
  eventSourceUrl?: string;
  user: TrackingUser;
  customData?: Record<string, string | number>;
};

export function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function normalizeEmail(value?: string | null) {
  const email = value?.trim().toLowerCase();
  return email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : undefined;
}

/**
 * Teléfono en el formato que pide Meta: solo dígitos con indicativo de país.
 * Sin indicativo se asume Colombia (57): celulares de 10 dígitos que empiezan por 3.
 */
export function normalizePhone(value?: string | null) {
  const digits = value?.replace(/\D/g, "") ?? "";
  if (/^3\d{9}$/.test(digits)) return `57${digits}`;
  if (/^573\d{9}$/.test(digits)) return digits;
  if (/^00\d{8,15}$/.test(digits)) return digits.slice(2);
  return value?.trim().startsWith("+") && digits.length >= 8 && digits.length <= 15 ? digits : undefined;
}

export function buildCapiPayload(event: CapiEventInput, testEventCode?: string) {
  const email = normalizeEmail(event.user.email);
  const phone = normalizePhone(event.user.phone);
  const userData: Record<string, string | string[]> = {};
  if (email) userData.em = [sha256(email)];
  if (phone) userData.ph = [sha256(phone)];
  if (event.user.fbp) userData.fbp = event.user.fbp;
  if (event.user.fbc) userData.fbc = event.user.fbc;
  if (event.user.ip) userData.client_ip_address = event.user.ip;
  if (event.user.userAgent) userData.client_user_agent = event.user.userAgent;

  const data: Record<string, unknown> = {
    event_name: META_EVENT_NAMES[event.eventName],
    event_time: Math.floor(event.eventTime.getTime() / 1000),
    event_id: event.eventId,
    action_source: event.actionSource,
    user_data: userData,
  };
  if (event.eventSourceUrl) data.event_source_url = event.eventSourceUrl;
  if (event.customData && Object.keys(event.customData).length) data.custom_data = event.customData;

  return { data: [data], ...(testEventCode ? { test_event_code: testEventCode } : {}) };
}

/** Meta pide al menos un identificador de usuario para atribuir el evento. */
export function hasUserIdentifier(payload: ReturnType<typeof buildCapiPayload>) {
  const userData = (payload.data[0].user_data ?? {}) as Record<string, unknown>;
  return ["em", "ph", "fbp", "fbc"].some((key) => key in userData) ||
    ("client_ip_address" in userData && "client_user_agent" in userData);
}

/** value de la conversión: utilidad estimada (margin) o monto (revenue). */
export function conversionValue(amount: number, mode: "margin" | "revenue", estimatedMargin: number) {
  const value = mode === "margin" ? amount * estimatedMargin : amount;
  return Math.round(value * 100) / 100;
}

export type SendResult = { ok: boolean; status: number; body: string };

export async function postToMeta(
  pixelId: string,
  accessToken: string,
  payload: ReturnType<typeof buildCapiPayload>,
  fetchImpl: typeof fetch = fetch,
): Promise<SendResult> {
  // El token va en el cuerpo, no en la URL, para que no quede en logs de acceso.
  const response = await fetchImpl(`https://graph.facebook.com/${GRAPH_API_VERSION}/${pixelId}/events`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, access_token: accessToken }),
    signal: AbortSignal.timeout(10_000),
  });
  return { ok: response.ok, status: response.status, body: (await response.text()).slice(0, 1000) };
}

const RETRY_DELAYS_MS = [0, 1_000, 4_000];

/** Hasta 3 intentos con backoff; reintenta solo fallas de red, 429 y 5xx. Nunca lanza. */
export async function sendWithRetry(
  send: () => Promise<SendResult>,
  sleep: (ms: number) => Promise<void> = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
) {
  let last: SendResult = { ok: false, status: 0, body: "not attempted" };
  let attempts = 0;
  for (const delay of RETRY_DELAYS_MS) {
    if (delay) await sleep(delay);
    attempts += 1;
    try {
      last = await send();
    } catch (error) {
      last = { ok: false, status: 0, body: error instanceof Error ? error.message.slice(0, 1000) : "network error" };
    }
    if (last.ok || (last.status >= 400 && last.status < 500 && last.status !== 429)) break;
  }
  return { ...last, attempts };
}
