import "server-only";

import prisma from "@/lib/prisma";
import { emptyMeasurementSettings, measurementSettingsSchema, type MeasurementSettings } from "./measurement-settings";

// Solo lectura/escritura de la configuración. Los permisos viven en measurement-access.ts
// para que los servicios de backend (tracking) no arrastren la autenticación.
const SETTINGS_KEY = "MARKETING_MEASUREMENT_SETTINGS";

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
