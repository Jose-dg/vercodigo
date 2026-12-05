import { randomInt, randomUUID } from "node:crypto";

import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { publicMarketingPath } from "@/lib/marketing/attribution";
import { marketingConfig } from "@/lib/marketing/config";
import { STORE_TYPES, generateRefCode } from "@/lib/marketing/lead-options";
import { createRateLimiter } from "@/lib/marketing/rate-limit";
import prisma from "@/lib/prisma";
import { attributionRow, attributionSchema, clientContext, leadSegment, pageUrl } from "@/lib/tracking/request-context";
import { dispatchTrackingEvent } from "@/lib/tracking/track-event";

/**
 * Clic en un botón de WhatsApp: crea un lead sin datos de contacto con un código
 * corto (refCode) y su atribución, y registra whatsapp_click (Contact en Meta, con
 * el mismo event_id que el navegador). El código viaja en el mensaje de WhatsApp
 * para que operación una el chat con la campaña.
 */
const FORM_VERSION = "2026-12-05";

const clickSchema = z.object({
  eventId: z.uuid(),
  placement: z.string().trim().max(60).regex(/^[a-z0-9_]+$/),
  audience: z.enum(["stores", "companies"]),
  storeType: z.enum(Object.keys(STORE_TYPES) as [keyof typeof STORE_TYPES, ...(keyof typeof STORE_TYPES)[]]).optional(),
  attribution: attributionSchema,
}).strict();

const isRateLimited = createRateLimiter(20, 10 * 60 * 1000);

export async function POST(request: NextRequest) {
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const parsed = clickSchema.safeParse(input);
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 422 });

  const { ip, userAgent } = clientContext(request.headers);
  if (isRateLimited(`ip:${ip ?? "unknown"}`)) return NextResponse.json({ ok: false }, { status: 429 });

  const { attribution, eventId, placement, audience, storeType } = parsed.data;
  const businessType = audience === "stores" && storeType ? STORE_TYPES[storeType] : null;
  const leadId = randomUUID();
  const attributionId = attribution.first ? randomUUID() : null;

  let refCode: string | null = null;
  for (let attempt = 0; attempt < 5 && !refCode; attempt += 1) {
    const candidate = generateRefCode(randomInt);
    try {
      await prisma.$transaction(async (tx) => {
        if (attributionId) {
          await tx.marketingAttribution.upsert({
            where: { id: attributionId },
            create: attributionRow(attributionId, attribution, leadSegment(audience, businessType)),
            update: {},
          });
        }
        await tx.marketingLead.create({
          data: {
            id: leadId, formVersion: FORM_VERSION, audience, channel: "whatsapp", refCode: candidate,
            businessType, country: "CO", consent: false, message: `WhatsApp: ${placement}`,
            landingPath: attribution.landingPath,
            utmSource: attribution.utmSource || null, utmMedium: attribution.utmMedium || null,
            utmCampaign: attribution.utmCampaign || null, utmContent: attribution.utmContent || null,
            attributionId,
          },
        });
      });
      refCode = candidate;
    } catch (error) {
      // Colisión del código corto: se intenta otro.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") continue;
      console.error("[whatsapp] lead storage failed", { leadId });
      return NextResponse.json({ ok: false }, { status: 503 });
    }
  }
  if (!refCode) return NextResponse.json({ ok: false }, { status: 503 });

  const landing = (attribution.last?.landingPage ?? attribution.landingPath).split(/[?#]/)[0];
  if (attribution.marketingConsent && publicMarketingPath(landing)) {
    await dispatchTrackingEvent({
      eventName: "whatsapp_click",
      eventId,
      actionSource: "website",
      leadId,
      eventSourceUrl: pageUrl(marketingConfig.brand.canonicalUrl, landing),
      user: { fbp: attribution.fbp, fbc: attribution.fbc, ip, userAgent },
      customData: { content_category: placement },
    });
  }
  return NextResponse.json({ ok: true, refCode }, { status: 201 });
}
