import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { publicMarketingPath } from "@/lib/marketing/attribution";
import { marketingConfig } from "@/lib/marketing/config";
import { attributionSchema, clientContext, pageUrl } from "@/lib/tracking/request-context";
import { dispatchTrackingEvent } from "@/lib/tracking/track-event";

/**
 * Eventos del navegador que también van a Meta CAPI. Hoy solo whatsapp_click
 * (Contact). El navegador solo lo envía con consentimiento de marketing.
 */
const eventSchema = z.object({
  event: z.literal("whatsapp_click"),
  eventId: z.uuid(),
  placement: z.string().trim().max(60).regex(/^[a-z0-9_]+$/),
  attribution: attributionSchema,
}).strict();

type RateBucket = { count: number; expiresAt: number };
const rateBuckets = new Map<string, RateBucket>();
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT = 20;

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
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const parsed = eventSchema.safeParse(input);
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 422 });

  const { ip, userAgent } = clientContext(request.headers);
  if (isRateLimited(`ip:${ip ?? "unknown"}`)) return NextResponse.json({ ok: false }, { status: 429 });

  const { attribution, eventId, placement } = parsed.data;
  const landing = attribution.last?.landingPage ?? attribution.landingPath;
  // Solo páginas medibles y con consentimiento de marketing declarado por el navegador.
  if (!attribution.marketingConsent || !publicMarketingPath(landing.split(/[?#]/)[0])) {
    return NextResponse.json({ ok: true, status: "ignored" }, { status: 202 });
  }

  await dispatchTrackingEvent({
    eventName: "whatsapp_click",
    eventId,
    actionSource: "website",
    eventSourceUrl: pageUrl(marketingConfig.brand.canonicalUrl, landing),
    user: { fbp: attribution.fbp, fbc: attribution.fbc, ip, userAgent },
    customData: { content_category: placement },
  });
  return NextResponse.json({ ok: true }, { status: 202 });
}
