import { NextResponse, type NextRequest } from "next/server";

import { getAuthenticatedActor } from "@/lib/auth/actor";
import { getMeasurementSettings } from "@/lib/marketing/measurement-store";
import { recordMarketingVisit, visitSchema } from "@/lib/marketing/visit-store";

const origins = new Set(["https://www.vercode.me", "https://vercode.me"]);

export async function POST(request: NextRequest) {
  if (!origins.has(request.headers.get("origin") ?? "")) return new NextResponse(null, { status: 403 });
  if (!request.headers.get("content-type")?.includes("application/json")) return new NextResponse(null, { status: 415 });
  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > 2048) return new NextResponse(null, { status: 413 });
    body = JSON.parse(text);
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  const parsed = visitSchema.safeParse(body);
  if (!parsed.success) return new NextResponse(null, { status: 422 });

  try {
    if (!(await getMeasurementSettings()).enabled) return new NextResponse(null, { status: 204 });
    const actor = await getAuthenticatedActor();
    await recordMarketingVisit(parsed.data, Boolean(actor));
    return new NextResponse(null, { status: 204 });
  } catch {
    console.error("No se pudo registrar la visita comercial");
    return new NextResponse(null, { status: 503 });
  }
}
