import { z } from "zod";

const measurementId = z.string().trim().toUpperCase().regex(/^G-[A-Z0-9]{1,30}$/, "Usa el ID de medición G-… de GA4.");
const propertyId = z.string().trim().regex(/^\d{1,20}$/, "Usa el ID numérico de la propiedad GA4.");
const cookiebotId = z.string().trim().toLowerCase().regex(/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/, "Usa el ID del grupo de dominios de Cookiebot.");

export const measurementSettingsSchema = z.object({
  enabled: z.boolean(),
  measurementId: measurementId.or(z.literal("")),
  propertyId: propertyId.or(z.literal("")),
  cookiebotId: cookiebotId.or(z.literal("")),
}).strict().refine((config) => !config.enabled || Boolean(config.measurementId && config.cookiebotId), {
  message: "Para activar la medición, ingresa los IDs de GA4 y Cookiebot.",
});

export type MeasurementSettings = z.infer<typeof measurementSettingsSchema>;
export type PublicMeasurementSettings = Pick<MeasurementSettings, "measurementId" | "cookiebotId">;

export const emptyMeasurementSettings: MeasurementSettings = {
  enabled: false, measurementId: "", propertyId: "", cookiebotId: "",
};

export function publicMeasurementSettings(config: MeasurementSettings): PublicMeasurementSettings | null {
  if (!config.enabled || !config.measurementId || !config.cookiebotId) return null;
  return { measurementId: config.measurementId, cookiebotId: config.cookiebotId };
}
