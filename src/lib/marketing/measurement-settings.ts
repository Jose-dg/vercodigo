import { z } from "zod";

const measurementId = z.string().trim().toUpperCase().regex(/^G-[A-Z0-9]{1,30}$/, "Usa el ID de medición G-… de GA4.");
const propertyId = z.string().trim().regex(/^\d{1,20}$/, "Usa el ID numérico de la propiedad GA4.");
const cookiebotId = z.string().trim().toLowerCase().regex(/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/, "Usa el ID del grupo de dominios de Cookiebot.");
const metaPixelId = z.string().trim().regex(/^\d{5,20}$/, "Usa el ID numérico del píxel de Meta.");
const linkedinPartnerId = z.string().trim().regex(/^\d{3,20}$/, "Usa el Partner ID numérico de LinkedIn.");
const metaDomainVerification = z.string().trim().regex(/^[a-z0-9]{10,64}$/i, "Usa el código de verificación de dominio de Meta (solo letras y números).");
const calcomLink = z.string().trim()
  .transform((value) => value.replace(/^https:\/\/(app\.)?cal\.com\//, "").replace(/\/$/, ""))
  .pipe(z.string().regex(/^[a-z0-9][a-z0-9_-]*(\/[a-z0-9][a-z0-9_-]*)?$/i, "Usa el enlace de Cal.com como usuario/evento (ej. vercode/reunion)."));
const httpsUrl = z.string().trim().max(500).refine((value) => {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}, "Usa un enlace https:// al archivo.");
const metaTestEventCode = z.string().trim().toUpperCase().regex(/^TEST[A-Z0-9]{1,20}$/, "Usa el código de prueba TEST… del Administrador de eventos.");

/**
 * Configuración de medición en Postgres (SystemConfig). Los campos nuevos tienen
 * valor por defecto para que la configuración ya guardada siga siendo válida.
 * El token de Conversions API NO va aquí: es secreto y vive en META_CAPI_ACCESS_TOKEN.
 */
export const measurementSettingsSchema = z.object({
  enabled: z.boolean(),
  measurementId: measurementId.or(z.literal("")),
  propertyId: propertyId.or(z.literal("")),
  cookiebotId: cookiebotId.or(z.literal("")),
  metaPixelId: metaPixelId.or(z.literal("")).default(""),
  linkedinPartnerId: linkedinPartnerId.or(z.literal("")).default(""),
  metaDomainVerification: metaDomainVerification.or(z.literal("")).default(""),
  /** Solo para pruebas: con valor, Meta muestra los eventos en "Probar eventos" y no los usa para optimizar. */
  metaTestEventCode: metaTestEventCode.or(z.literal("")).default(""),
  /** margin: Meta optimiza hacia utilidad (monto × margen estimado); revenue: hacia el monto. */
  conversionValueMode: z.enum(["margin", "revenue"]).default("margin"),
  /** Agenda de reuniones de /empresas (usuario/evento de Cal.com). Vacío: sin agenda embebida. */
  calcomLink: z.literal("").or(calcomLink).default(""),
  /** Archivo del "Calendario de bienestar 2027". Vacío: la sección de descarga no se muestra. */
  wellbeingCalendarUrl: httpsUrl.or(z.literal("")).default(""),
  estimatedMargin: z.number().gt(0, "El margen estimado debe ser mayor a 0.").lt(1, "El margen estimado debe ser menor a 1 (ej. 0.075).").default(0.075),
}).strict().refine((config) => !config.enabled || Boolean(config.measurementId && config.cookiebotId), {
  message: "Para activar la medición, ingresa los IDs de GA4 y Cookiebot.",
});

export type MeasurementSettings = z.infer<typeof measurementSettingsSchema>;
/** Lo único que llega al navegador: IDs públicos. */
export type PublicMeasurementSettings = Pick<MeasurementSettings, "measurementId" | "cookiebotId"> &
  Partial<Pick<MeasurementSettings, "metaPixelId" | "linkedinPartnerId">>;

export const emptyMeasurementSettings: MeasurementSettings = {
  enabled: false, measurementId: "", propertyId: "", cookiebotId: "",
  metaPixelId: "", linkedinPartnerId: "", metaDomainVerification: "", metaTestEventCode: "",
  conversionValueMode: "margin", estimatedMargin: 0.075, calcomLink: "", wellbeingCalendarUrl: "",
};

export function publicMeasurementSettings(config: MeasurementSettings): PublicMeasurementSettings | null {
  if (!config.enabled || !config.measurementId || !config.cookiebotId) return null;
  return {
    measurementId: config.measurementId,
    cookiebotId: config.cookiebotId,
    ...(config.metaPixelId ? { metaPixelId: config.metaPixelId } : {}),
    ...(config.linkedinPartnerId ? { linkedinPartnerId: config.linkedinPartnerId } : {}),
  };
}
