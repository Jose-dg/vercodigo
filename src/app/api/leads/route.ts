import { createHash, randomUUID } from "node:crypto";

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { marketingConfig } from "@/lib/marketing/config";
import { EMPLOYEE_RANGES, STORE_TYPES } from "@/lib/marketing/lead-options";
import { PRIVACY_POLICY_VERSION } from "@/lib/marketing/privacy";
import { createRateLimiter } from "@/lib/marketing/rate-limit";
import prisma from "@/lib/prisma";
import { attributionRow, attributionSchema, clientContext, leadSegment, pageUrl } from "@/lib/tracking/request-context";
import { dispatchTrackingEvent } from "@/lib/tracking/track-event";

const FORM_VERSION = "2026-12-05";

const name = z.string().trim().min(2).max(120);
const company = z.string().trim().min(2).max(160);
const email = z.string().trim().toLowerCase().pipe(z.email()).pipe(z.string().max(160));
const whatsapp = z.string().trim().max(40).refine((value) => {
  const digits = value.replace(/\D/g, "").length;
  return digits >= 7 && digits <= 15;
}, "Escribe un número de WhatsApp válido.");

const common = {
  consent: z.literal(true),
  /** Honeypot: un humano no lo ve ni lo llena. */
  website: z.string().max(200).optional(),
  /** event_id del evento Lead del navegador; la API lo reusa en CAPI para deduplicar. */
  eventId: z.uuid().optional(),
  attribution: attributionSchema,
};

/** Tiendas: máximo 4 campos. */
const storeForm = z.object({
  form: z.literal("store"),
  name,
  storeName: company,
  whatsapp,
  city: z.string().trim().min(2).max(80),
  storeType: z.enum(Object.keys(STORE_TYPES) as [keyof typeof STORE_TYPES, ...(keyof typeof STORE_TYPES)[]]).optional(),
  ...common,
}).strict();

/** Empresas (Rewards). */
const companyForm = z.object({
  form: z.literal("company"),
  name,
  role: z.string().trim().min(2).max(120),
  workEmail: email,
  companyName: company,
  employeeRange: z.enum(EMPLOYEE_RANGES),
  ...common,
}).strict();

/** Descarga del Calendario de bienestar. */
const resourceForm = z.object({
  form: z.literal("resource"),
  name,
  workEmail: email,
  companyName: company,
  ...common,
}).strict();

const leadSchema = z.discriminatedUnion("form", [storeForm, companyForm, resourceForm]);
type LeadInput = z.infer<typeof leadSchema>;

const isRateLimited = createRateLimiter(5, 10 * 60 * 1000);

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

/** Columnas del lead según el formulario. */
function leadFields(lead: LeadInput) {
  switch (lead.form) {
    case "store":
      return {
        audience: "stores" as const, channel: "form" as const, name: lead.name, companyName: lead.storeName,
        whatsapp: lead.whatsapp, city: lead.city, businessType: lead.storeType ? STORE_TYPES[lead.storeType] : null,
      };
    case "company":
      return {
        audience: "companies" as const, channel: "form" as const, name: lead.name, role: lead.role,
        workEmail: lead.workEmail, companyName: lead.companyName, recipientCountRange: lead.employeeRange,
      };
    case "resource":
      return {
        audience: "companies" as const, channel: "resource" as const, name: lead.name,
        workEmail: lead.workEmail, companyName: lead.companyName, message: "Descarga: Calendario de bienestar 2027",
      };
  }
}

function contactKey(lead: LeadInput) {
  const contact = lead.form === "store" ? lead.whatsapp.replace(/\D/g, "") : lead.workEmail;
  return createHash("sha256").update(contact).digest("hex");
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

  const lead = parsed.data;
  if (lead.website) {
    return NextResponse.json({ ok: true, message: "Solicitud recibida.", requestId }, { status: 201 });
  }

  const { ip } = clientContext(request.headers);
  if (isRateLimited(`ip:${ip ?? "unknown"}`) || isRateLimited(`contact:${contactKey(lead)}`)) {
    return NextResponse.json(
      { ok: false, code: "RATE_LIMITED", message: "Recibimos varios intentos. Espera unos minutos o escríbenos por WhatsApp." },
      { status: 429 },
    );
  }

  const fields = leadFields(lead);
  const attribution = lead.attribution;
  const attributionId = attribution.first ? randomUUID() : null;
  try {
    await prisma.$transaction(async (tx) => {
      if (attributionId) {
        await tx.marketingAttribution.create({
          data: attributionRow(attributionId, attribution, leadSegment(fields.audience, fields.businessType)),
        });
      }
      await tx.marketingLead.create({
        data: {
          id: requestId,
          formVersion: FORM_VERSION,
          ...fields,
          country: "CO",
          consent: true,
          consentPolicyVersion: PRIVACY_POLICY_VERSION,
          landingPath: attribution.landingPath,
          referrer: sanitizeReferrer(attribution.referrer),
          utmSource: attribution.utmSource || null,
          utmMedium: attribution.utmMedium || null,
          utmCampaign: attribution.utmCampaign || null,
          utmContent: attribution.utmContent || null,
          attributionId,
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
        user: {
          email: "workEmail" in fields ? fields.workEmail : null,
          phone: "whatsapp" in fields ? fields.whatsapp : null,
          fbp: attribution.fbp, fbc: attribution.fbc, ...clientContext(request.headers),
        },
        customData: { content_category: lead.form },
      });
    }
    return NextResponse.json(
      { ok: true, persisted: true, message: "Recibimos tu solicitud. El equipo comercial te contactará pronto.", requestId },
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
