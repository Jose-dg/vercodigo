import "server-only";

import { actorIsPlatform, type AuthenticatedActor } from "@/lib/auth/actor";
import prisma from "@/lib/prisma";
import { emptyMeasurementSettings, measurementSettingsSchema, type MeasurementSettings } from "./measurement-settings";

const SETTINGS_KEY = "MARKETING_MEASUREMENT_SETTINGS";
const EDITOR_KEY = "MARKETING_MEASUREMENT_EDITOR";

export async function getMeasurementSettings(): Promise<MeasurementSettings> {
  const row = await prisma.systemConfig.findUnique({ where: { key: SETTINGS_KEY }, select: { value: true } });
  if (!row) return emptyMeasurementSettings;
  try {
    const result = measurementSettingsSchema.safeParse(JSON.parse(row.value));
    return result.success ? result.data : emptyMeasurementSettings;
  } catch {
    return emptyMeasurementSettings;
  }
}

export async function saveMeasurementSettings(settings: MeasurementSettings) {
  const value = JSON.stringify(settings);
  await prisma.systemConfig.upsert({ where: { key: SETTINGS_KEY }, create: { key: SETTINGS_KEY, value }, update: { value } });
}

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
