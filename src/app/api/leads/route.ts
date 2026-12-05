import { createHash, randomUUID } from "node:crypto";

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { marketingConfig } from "@/lib/marketing/config";
import { PRIVACY_POLICY_VERSION } from "@/lib/marketing/privacy";
import prisma from "@/lib/prisma";
import { attributionRow, attributionSchema, clientContext, leadSegment, pageUrl } from "@/lib/tracking/request-context";
import { dispatchTrackingEvent } from "@/lib/tracking/track-event";

const FORM_VERSION = "2026-12-04";
const optionalText = (max: number) => z.string().trim().max(max).optional();

function sanitizeReferrer(value?: string) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return `${url.origin}${url.pathname}`;
  } catch {
    return null;
  }
}

const leadSchema = z.object({
  audience: z.enum(["stores", "companies"]),
  name: z.string().trim().min(2).max(120),
  role: z.string().trim().min(2).max(120),
  workEmail: z.string().trim().email().max(160),
  whatsapp: optionalText(40),
  companyName: z.string().trim().min(2).max(160),
  country: z.literal("CO"),
  businessType: optionalText(100),
  recipientCountRange: optionalText(40),
  message: optionalText(600),
  consent: z.literal(true),
  website: optionalText(200),
  /** event_id del evento Lead del navegador; la API lo reusa en CAPI para deduplicar. */
  eventId: z.uuid().optional(),
  attribution: attributionSchema,
}).strict().superRefine((lead, context) => {
  if (lead.audience === "stores" && !lead.whatsapp) {
    context.addIssue({ code: "custom", path: ["whatsapp"], message: "WhatsApp es obligatorio para tiendas." });
  }
  if (lead.audience === "stores" && !lead.businessType) {
    context.addIssue({ code: "custom", path: ["businessType"], message: "Selecciona el tipo de negocio." });
  }
  if (lead.audience === "companies" && !lead.recipientCountRange) {
    context.addIssue({ code: "custom", path: ["recipientCountRange"], message: "Selecciona un rango de destinatarios." });
  }
});

type RateBucket = { count: number; expiresAt: number };
const rateBuckets = new Map<string, RateBucket>();
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT = 5;

function isRateLimited(key: string) {
  const now = Date.now();
  const current = rateBuckets.get(key);
  if (!current || current.expiresAt <= now) {
    rateBuckets.set(key, { count: 1, expiresAt: now + RATE_WINDOW_MS });
    return false;
  }
  current.count += 1;
  return current.count > RATE_LIMIT;
}

export async function POST(request: NextRequest) {
  const requestId = randomUUID();
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return NextResponse.json({ ok: false, code: "VALIDATION", message: "Formato de solicitud inválido." }, { status: 400 });
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ ok: false, code: "VALIDATION", message: "La solicitud no contiene JSON válido." }, { status: 400 });
  }

  const parsed = leadSchema.safeParse(input);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, code: "VALIDATION", message: "Revisa los campos señalados.", fieldErrors: z.flattenError(parsed.error).fieldErrors },
      { status: 422 },
    );
  }

  if (parsed.data.website) {
    return NextResponse.json({ ok: true, message: "Solicitud recibida.", requestId }, { status: 201 });
  }

  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const lead = parsed.data;
  const workEmail = lead.workEmail.toLowerCase();
  const emailHash = createHash("sha256").update(workEmail).digest("hex");
  if (isRateLimited(`ip:${forwardedFor}`) || isRateLimited(`email:${emailHash}`)) {
    return NextResponse.json(
      { ok: false, code: "RATE_LIMITED", message: "Recibimos varios intentos. Espera unos minutos o escríbenos por WhatsApp." },
      { status: 429 },
    );
  }

  const attribution = lead.attribution;
  const attributionId = attribution.first ? randomUUID() : null;
  try {
    await prisma.$transaction(async (tx) => {
      if (attributionId) {
        await tx.marketingAttribution.create({
          data: attributionRow(attributionId, attribution, leadSegment(lead.audience, lead.businessType)),
        });
      }
      await tx.marketingLead.create({
        data: {
          id: requestId,
          formVersion: FORM_VERSION,
          audience: lead.audience,
          name: lead.name,
          role: lead.role,
          workEmail,
          whatsapp: lead.whatsapp || null,
          companyName: lead.companyName,
          country: lead.country,
          businessType: lead.businessType || null,
          recipientCountRange: lead.recipientCountRange || null,
          message: lead.message || null,
          consent: lead.consent,
          landingPath: attribution.landingPath,
          referrer: sanitizeReferrer(attribution.referrer),
          utmSource: attribution.utmSource || null,
          utmMedium: attribution.utmMedium || null,
          utmCampaign: attribution.utmCampaign || null,
          utmContent: attribution.utmContent || null,
          attributionId,
          consentPolicyVersion: PRIVACY_POLICY_VERSION,
        },
        select: { id: true },
      });
    });
    // Meta CAPI solo con consentimiento de marketing; mismo event_id que el píxel.
    if (attribution.marketingConsent && lead.eventId) {
      await dispatchTrackingEvent({
        eventName: "lead",
        eventId: lead.eventId,
        actionSource: "website",
        leadId: requestId,
        eventSourceUrl: pageUrl(marketingConfig.brand.canonicalUrl, attribution.last?.landingPage ?? attribution.landingPath),
        user: { email: workEmail, phone: lead.whatsapp, fbp: attribution.fbp, fbc: attribution.fbc, ...clientContext(request.headers) },
        customData: { content_category: lead.audience },
      });
    }
    return NextResponse.json(
      { ok: true, persisted: true, message: "Recibimos tu solicitud. El equipo comercial revisará la información y se pondrá en contacto.", requestId },
      { status: 201 },
    );
  } catch {
    console.error("Lead storage failed", { requestId, code: "STORAGE_UNAVAILABLE" });
    return NextResponse.json(
      { ok: false, code: "STORAGE_UNAVAILABLE", message: "No pudimos guardar la solicitud en este momento. Escríbenos por WhatsApp para continuar." },
      { status: 503 },
    );
  }
}
