import "server-only";

import { actorIsPlatform, type AuthenticatedActor } from "@/lib/auth/actor";
import prisma from "@/lib/prisma";

const EDITOR_KEY = "MARKETING_MEASUREMENT_EDITOR";

export async function getMeasurementEditorId() {
  const row = await prisma.systemConfig.findUnique({ where: { key: EDITOR_KEY }, select: { value: true } });
  return row?.value || null;
}

export async function canManageMeasurement(actor: AuthenticatedActor) {
  return actorIsPlatform(actor) || (await getMeasurementEditorId()) === actor.id;
}

export async function saveMeasurementEditor(id: string) {
  await prisma.systemConfig.upsert({ where: { key: EDITOR_KEY }, create: { key: EDITOR_KEY, value: id }, update: { value: id } });
}
