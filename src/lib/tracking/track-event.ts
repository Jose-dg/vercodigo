import "server-only";

import { randomUUID } from "node:crypto";

import { Prisma } from "@prisma/client";
import { after } from "next/server";

import { getMeasurementSettings } from "@/lib/marketing/measurement-store";
import prisma from "@/lib/prisma";
import {
  buildCapiPayload, hasUserIdentifier, postToMeta, sendWithRetry,
  type ActionSource, type TrackingEventName, type TrackingUser,
} from "./meta-capi";

export type DispatchInput = {
  eventName: TrackingEventName;
  /** event_id compartido con el navegador, o "<evento>:<companyId>" para hitos de backend. */
  eventId: string;
  actionSource: ActionSource;
  user: TrackingUser;
  eventSourceUrl?: string;
  customData?: Record<string, string | number>;
  companyId?: string;
  leadId?: string;
  eventTime?: Date;
};

/**
 * Corre trabajo después de responder. after() solo existe dentro de una solicitud
 * (rutas, server actions); en scripts y pruebas se ejecuta en segundo plano igual.
 */
export function runAfterResponse(task: () => Promise<unknown>) {
  const safe = () => task().catch((error) => console.error("[tracking] background task failed", error));
  try {
    after(safe);
  } catch {
    void safe();
  }
}

/**
 * Registra el evento en TrackingEventLog y lo envía a Meta CAPI en segundo plano.
 * El eventId es único: si ya existe, el evento ya se envió (o está en curso) y no se
 * repite. Nunca lanza ni bloquea el flujo del usuario.
 */
export async function dispatchTrackingEvent(input: DispatchInput) {
  try {
    const settings = await getMeasurementSettings();
    const token = process.env.META_CAPI_ACCESS_TOKEN?.trim();
    const payload = buildCapiPayload({
      eventName: input.eventName,
      eventId: input.eventId,
      eventTime: input.eventTime ?? new Date(),
      actionSource: input.actionSource,
      eventSourceUrl: input.eventSourceUrl,
      user: input.user,
      customData: input.customData,
    }, settings.metaTestEventCode || undefined);

    const skipReason = !settings.enabled || !settings.metaPixelId ? "pixel_not_configured"
      : !token ? "token_not_configured"
        : !hasUserIdentifier(payload) ? "no_user_identifier" : null;

    const id = randomUUID();
    try {
      await prisma.trackingEventLog.create({
        data: {
          id,
          eventId: input.eventId,
          eventName: input.eventName,
          companyId: input.companyId,
          leadId: input.leadId,
          status: skipReason ? "skipped" : "pending",
          lastResponse: skipReason,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return { status: "duplicate" as const };
      throw error;
    }
    if (skipReason) return { status: "skipped" as const, reason: skipReason };

    runAfterResponse(async () => {
      const result = await sendWithRetry(() => postToMeta(settings.metaPixelId, token!, payload));
      await prisma.trackingEventLog.update({
        where: { id },
        data: {
          status: result.ok ? "sent" : "failed",
          attempts: result.attempts,
          lastResponse: `${result.status} ${result.body}`.slice(0, 1000),
          sentAt: result.ok ? new Date() : null,
        },
      });
      if (!result.ok) console.error("[tracking] Meta CAPI rejected event", { eventId: input.eventId, status: result.status });
    });
    return { status: "queued" as const };
  } catch (error) {
    console.error("[tracking] dispatch failed", { eventId: input.eventId, error: error instanceof Error ? error.message : error });
    return { status: "error" as const };
  }
}
