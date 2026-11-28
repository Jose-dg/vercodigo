import { NextResponse } from "next/server";

import { publicMeasurementSettings } from "@/lib/marketing/measurement-settings";
import { getMeasurementSettings } from "@/lib/marketing/measurement-store";

const headers = { "Cache-Control": "no-store" };

export async function GET() {
  try {
    return NextResponse.json(publicMeasurementSettings(await getMeasurementSettings()), { headers });
  } catch {
    console.error("No se pudo leer la configuración pública de medición");
    return NextResponse.json(null, { status: 503, headers });
  }
}
