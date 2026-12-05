"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { actorIsPlatform, getAuthenticatedActor } from "@/lib/auth/actor";
import { measurementSettingsSchema } from "@/lib/marketing/measurement-settings";
import { canManageMeasurement, saveMeasurementEditor } from "@/lib/marketing/measurement-access";
import { saveMeasurementSettings } from "@/lib/marketing/measurement-store";
import prisma from "@/lib/prisma";

type State = { ok: boolean; message: string };

export async function updateMeasurement(_previous: State, form: FormData): Promise<State> {
  const actor = await getAuthenticatedActor();
  if (!actor || !(await canManageMeasurement(actor))) return { ok: false, message: "No tienes acceso a esta configuración." };

  const config = measurementSettingsSchema.safeParse({
    enabled: form.get("enabled") === "on",
    measurementId: form.get("measurementId") ?? "",
    propertyId: form.get("propertyId") ?? "",
    cookiebotId: form.get("cookiebotId") ?? "",
    metaPixelId: form.get("metaPixelId") ?? "",
    linkedinPartnerId: form.get("linkedinPartnerId") ?? "",
    metaDomainVerification: form.get("metaDomainVerification") ?? "",
    metaTestEventCode: form.get("metaTestEventCode") ?? "",
    conversionValueMode: form.get("conversionValueMode") ?? "margin",
    calcomLink: form.get("calcomLink") ?? "",
    wellbeingCalendarUrl: form.get("wellbeingCalendarUrl") ?? "",
    estimatedMargin: Number(String(form.get("estimatedMargin") ?? "").replace(",", ".")),
  });
  if (!config.success) return { ok: false, message: config.error.issues[0].message };

  try {
    await saveMeasurementSettings(config.data);
  } catch {
    return { ok: false, message: "No se pudo guardar la configuración. Intenta de nuevo." };
  }
  revalidatePath("/marketing/configuracion");
  revalidatePath("/admin/solicitudes");
  revalidatePath("/empresas");
  return { ok: true, message: "Configuración guardada." };
}

export async function updateMeasurementEditor(_previous: State, form: FormData): Promise<State> {
  const actor = await getAuthenticatedActor();
  if (!actor || !actorIsPlatform(actor)) return { ok: false, message: "Solo un administrador de plataforma puede asignar este acceso." };

  const email = z.string().trim().toLowerCase().max(254).pipe(z.email().or(z.literal(""))).safeParse(form.get("email"));
  if (!email.success) return { ok: false, message: "Ingresa el correo de una cuenta existente." };

  try {
    const editor = email.data ? await prisma.user.findUnique({
      where: { email: email.data }, select: { id: true, isActive: true, clerkUserId: true },
    }) : null;
    if (email.data && (!editor?.isActive || !editor.clerkUserId)) {
      return { ok: false, message: "No encontramos una cuenta activa con inicio de sesión habilitado para ese correo." };
    }
    await saveMeasurementEditor(editor?.id ?? "");
  } catch {
    return { ok: false, message: "No se pudo actualizar el acceso. Intenta de nuevo." };
  }
  revalidatePath("/marketing/configuracion");
  return { ok: true, message: email.data ? "Acceso de marketing actualizado." : "Acceso delegado retirado." };
}
