import type { Metadata } from "next";

import { marketingConfig } from "./config";
import { getMeasurementSettings } from "./measurement-store";
import { emptyMeasurementSettings, type MeasurementSettings } from "./measurement-settings";

/** Configuración de marketing para páginas estáticas: sin base (p. ej. en el build) usa los valores vacíos. */
export async function landingSettings(): Promise<MeasurementSettings> {
  try {
    return await getMeasurementSettings();
  } catch {
    return emptyMeasurementSettings;
  }
}

/** Metadatos de una landing: canonical, Open Graph y la verificación de dominio de Meta guardada en la BD. */
export async function landingMetadata({ path, title, description }: { path: string; title: string; description: string }): Promise<Metadata> {
  const { metaDomainVerification } = await landingSettings();
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: marketingConfig.brand.name, locale: "es_CO", type: "website" },
    twitter: { card: "summary", title, description },
    ...(metaDomainVerification ? { other: { "facebook-domain-verification": metaDomainVerification } } : {}),
  };
}
