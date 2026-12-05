import "server-only";

import { getMeasurementSettings } from "@/lib/marketing/measurement-store";
import prisma from "@/lib/prisma";
import { conversionValue, normalizeEmail, normalizePhone } from "./meta-capi";
import { dispatchTrackingEvent, runAfterResponse } from "./track-event";

/**
 * Hitos del embudo por empresa, enviados a Meta como eventos de backend
 * (action_source = system_generated). Reglas:
 * - Solo si la empresa viene de una solicitud con consentimiento de marketing.
 * - "Primera" se decide por el historial: el movimiento recibido debe ser el más
 *   antiguo de su tipo. Empresas con historial previo nunca disparan.
 * - El eventId "<evento>:<companyId>" es único: un hito se envía una sola vez.
 * Todo corre después de responder y nunca lanza.
 */

const LEAD_MATCH_WINDOW_DAYS = 180;

async function consentedLead(companyId: string) {
  return prisma.marketingLead.findFirst({
    where: { companyId, attribution: { marketingConsent: true } },
    orderBy: { submittedAt: "desc" },
    select: { id: true, workEmail: true, whatsapp: true, attribution: { select: { fbp: true, fbc: true } } },
  });
}

type ConsentedLead = NonNullable<Awaited<ReturnType<typeof consentedLead>>>;

function leadUser(lead: ConsentedLead) {
  return { email: lead.workEmail, phone: lead.whatsapp, fbp: lead.attribution?.fbp, fbc: lead.attribution?.fbc };
}

/**
 * Enlaza la empresa con la solicitud más reciente sin empresa que coincida por
 * correo o por teléfono/WhatsApp normalizado. Devuelve el id del lead enlazado.
 */
export async function linkLeadToCompany(company: { id: string; email: string; phone: string }) {
  const email = normalizeEmail(company.email);
  const phone = normalizePhone(company.phone);
  if (!email && !phone) return null;
  const since = new Date(Date.now() - LEAD_MATCH_WINDOW_DAYS * 86_400_000);
  const candidates = await prisma.marketingLead.findMany({
    where: {
      companyId: null,
      submittedAt: { gte: since },
      OR: [...(email ? [{ workEmail: email }] : []), ...(phone ? [{ whatsapp: { not: null } }] : [])],
    },
    orderBy: { submittedAt: "desc" },
    take: 500,
    select: { id: true, workEmail: true, whatsapp: true },
  });
  const match = candidates.find((lead) =>
    (email && normalizeEmail(lead.workEmail) === email) || (phone && normalizePhone(lead.whatsapp) === phone));
  if (!match) return null;
  // CAS: si otro proceso lo enlazó primero, no se pisa.
  const linked = await prisma.marketingLead.updateMany({
    where: { id: match.id, companyId: null },
    data: { companyId: company.id, linkedAt: new Date() },
  });
  return linked.count ? match.id : null;
}

/** cuenta_aprobada (CompleteRegistration): la plataforma creó la empresa. */
export function trackAccountApproved(company: { id: string; email: string; phone: string }) {
  runAfterResponse(async () => {
    await linkLeadToCompany(company);
    const lead = await consentedLead(company.id);
    if (!lead) return;
    await dispatchTrackingEvent({
      eventName: "cuenta_aprobada",
      eventId: `cuenta_aprobada:${company.id}`,
      actionSource: "system_generated",
      companyId: company.id,
      leadId: lead.id,
      user: leadUser(lead),
    });
  });
}

/** primera_recarga: el abono recibido es el primero confirmado de la empresa. */
export function trackFirstRecharge(companyId: string, walletTransactionId: string) {
  runAfterResponse(async () => {
    const earliest = await prisma.walletTransaction.findFirst({
      where: { type: "RECHARGE", status: "CONFIRMED", wallet: { companyId } },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: { id: true, amount: true, wallet: { select: { currency: true } } },
    });
    if (earliest?.id !== walletTransactionId) return;
    const lead = await consentedLead(companyId);
    if (!lead) return;
    await dispatchTrackingEvent({
      eventName: "primera_recarga",
      eventId: `primera_recarga:${companyId}`,
      actionSource: "system_generated",
      companyId,
      leadId: lead.id,
      user: leadUser(lead),
      customData: { value: earliest.amount, currency: earliest.wallet.currency },
    });
  });
}

export type PurchaseRef = { codePurchaseId: string } | { cardActivationId: string };

/**
 * primera_compra (Purchase): el consumo de esta compra de códigos o activación QR
 * es el primero de la empresa. value según la configuración (utilidad o monto).
 */
export function trackFirstPurchase(companyId: string, ref: PurchaseRef) {
  runAfterResponse(async () => {
    const earliest = await prisma.walletTransaction.findFirst({
      where: {
        type: "CONSUMPTION",
        wallet: { companyId },
        OR: [{ codePurchaseId: { not: null } }, { cardActivationId: { not: null } }],
      },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: { amount: true, codePurchaseId: true, cardActivationId: true, wallet: { select: { currency: true } } },
    });
    if (!earliest) return;
    const isThis = "codePurchaseId" in ref
      ? earliest.codePurchaseId === ref.codePurchaseId
      : earliest.cardActivationId === ref.cardActivationId;
    if (!isThis) return;
    const lead = await consentedLead(companyId);
    if (!lead) return;
    const settings = await getMeasurementSettings();
    await dispatchTrackingEvent({
      eventName: "primera_compra",
      eventId: `primera_compra:${companyId}`,
      actionSource: "system_generated",
      companyId,
      leadId: lead.id,
      user: leadUser(lead),
      customData: {
        value: conversionValue(earliest.amount, settings.conversionValueMode, settings.estimatedMargin),
        currency: earliest.wallet.currency,
      },
    });
  });
}
