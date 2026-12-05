import { createHmac, timingSafeEqual } from "node:crypto";

import { NextRequest, NextResponse } from "next/server";

import prisma from "@/lib/prisma";
import { normalizeEmail } from "@/lib/tracking/meta-capi";
import { dispatchTrackingEvent } from "@/lib/tracking/track-event";

/**
 * Webhook de Cal.com (BOOKING_CREATED) → reunion_agendada (Schedule en Meta).
 * Firma: HMAC-SHA256 hex del cuerpo con CALCOM_WEBHOOK_SECRET, en x-cal-signature-256.
 * Solo se envía a Meta si el correo del asistente corresponde a una solicitud con
 * consentimiento de marketing. Mover el lead de etapa queda para la fase del CRM.
 */
function validSignature(rawBody: string, signature: string | null) {
  const secret = process.env.CALCOM_WEBHOOK_SECRET?.trim();
  if (!secret || !signature) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(rawBody).digest("hex"));
  const received = Buffer.from(signature.trim());
  return expected.length === received.length && timingSafeEqual(expected, received);
}

type CalcomBooking = {
  triggerEvent?: string;
  payload?: { uid?: string; attendees?: { email?: string }[] };
};

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  if (!validSignature(rawBody, request.headers.get("x-cal-signature-256"))) {
    return NextResponse.json({ error: "invalid_signature" }, { status: 401 });
  }
  let body: CalcomBooking;
  try {
    body = JSON.parse(rawBody) as CalcomBooking;
  } catch {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }
  if (body.triggerEvent !== "BOOKING_CREATED") return NextResponse.json({ ok: true, status: "ignored" });

  const uid = body.payload?.uid?.slice(0, 120);
  const emails = (body.payload?.attendees ?? []).map((attendee) => normalizeEmail(attendee.email)).filter((email): email is string => Boolean(email));
  if (!uid || !emails.length) return NextResponse.json({ error: "invalid_payload" }, { status: 400 });

  const lead = await prisma.marketingLead.findFirst({
    where: { workEmail: { in: emails }, attribution: { marketingConsent: true } },
    orderBy: { submittedAt: "desc" },
    select: { id: true, workEmail: true, whatsapp: true, companyId: true, attribution: { select: { fbp: true, fbc: true } } },
  });
  if (!lead) return NextResponse.json({ ok: true, status: "no_consented_lead" });

  await dispatchTrackingEvent({
    eventName: "reunion_agendada",
    eventId: `reunion_agendada:${uid}`,
    actionSource: "system_generated",
    leadId: lead.id,
    companyId: lead.companyId ?? undefined,
    user: { email: lead.workEmail, phone: lead.whatsapp, fbp: lead.attribution?.fbp, fbc: lead.attribution?.fbc },
  });
  return NextResponse.json({ ok: true });
}
