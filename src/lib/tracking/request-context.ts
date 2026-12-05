import { z } from "zod";

import type { MarketingSegment, Prisma } from "@prisma/client";

/** Validación compartida de la atribución que envía el navegador. */
const code = (max: number) => z.string().trim().max(max).regex(/^[a-z0-9][a-z0-9_-]*$/i).optional();
const text = (max: number) => z.string().trim().max(max).optional();

export const touchSchema = z.object({
  at: z.iso.datetime(),
  landingPage: z.string().trim().min(1).max(200).regex(/^\//),
  referrer: text(500),
  utmSource: code(120), utmMedium: code(120), utmCampaign: code(160), utmContent: code(160), utmTerm: code(160),
  fbclid: code(512), gclid: code(512), liFatId: code(512),
}).strict();

export const metaIdSchema = z.string().trim().max(600).regex(/^fb\.\d\.\d{10,16}\.[A-Za-z0-9_.-]+$/);

export const attributionSchema = z.object({
  landingPath: z.string().trim().min(1).max(200),
  referrer: text(500),
  utmSource: text(120),
  utmMedium: text(120),
  utmCampaign: text(160),
  utmContent: text(160),
  utmTerm: text(160),
  visitorId: z.uuid().optional(),
  first: touchSchema.optional(),
  last: touchSchema.optional(),
  fbp: metaIdSchema.optional(),
  fbc: metaIdSchema.optional(),
  marketingConsent: z.boolean().optional(),
}).strict();

export type AttributionInput = z.infer<typeof attributionSchema>;
type Touch = z.infer<typeof touchSchema>;

function sanitizeReferrer(value?: string) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.origin : null;
  } catch {
    return null;
  }
}

function touchColumns(prefix: "first" | "last", touch?: Touch) {
  if (!touch) return {};
  return {
    [`${prefix}At`]: new Date(touch.at),
    [`${prefix}Source`]: touch.utmSource ?? null,
    [`${prefix}Medium`]: touch.utmMedium ?? null,
    [`${prefix}Campaign`]: touch.utmCampaign ?? null,
    [`${prefix}Content`]: touch.utmContent ?? null,
    [`${prefix}Term`]: touch.utmTerm ?? null,
    [`${prefix}Fbclid`]: touch.fbclid ?? null,
    [`${prefix}Gclid`]: touch.gclid ?? null,
    [`${prefix}LiFatId`]: touch.liFatId ?? null,
    [`${prefix}LandingPage`]: touch.landingPage,
    [`${prefix}Referrer`]: sanitizeReferrer(touch.referrer),
  };
}

/** Fila de MarketingAttribution. Sin consentimiento de marketing no se guardan fbp/fbc. */
export function attributionRow(id: string, input: AttributionInput, segment: MarketingSegment | null): Prisma.MarketingAttributionCreateInput {
  const consent = input.marketingConsent === true;
  return {
    id,
    visitorId: input.visitorId ?? null,
    segment,
    marketingConsent: consent,
    fbp: consent ? input.fbp ?? null : null,
    fbc: consent ? input.fbc ?? null : null,
    ...touchColumns("first", input.first),
    ...touchColumns("last", input.last ?? input.first),
  };
}

export function leadSegment(audience: "stores" | "companies", businessType?: string | null): MarketingSegment | null {
  if (audience === "companies") return "empresa_rewards";
  if (businessType === "Tienda de videojuegos") return "tienda_gamer";
  if (businessType === "Tienda de tecnología") return "tienda_tecnologia";
  return null;
}

/** IP y user agent para CAPI (Vercel pone la IP del cliente primero en x-forwarded-for). */
export function clientContext(headers: Headers) {
  const ip = headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
  return { ip, userAgent: headers.get("user-agent")?.slice(0, 512) || null };
}

/** URL de la página sin query ni fragmento, para event_source_url. */
export function pageUrl(origin: string, path: string) {
  return new URL(path.split(/[?#]/)[0] || "/", origin).href;
}
