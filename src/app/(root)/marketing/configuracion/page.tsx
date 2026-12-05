import { notFound } from "next/navigation";
import Link from "next/link";

import { actorIsPlatform, requireAuthenticatedActor } from "@/lib/auth/actor";
import { canManageMeasurement, getMeasurementEditorId } from "@/lib/marketing/measurement-access";
import { getMeasurementSettings } from "@/lib/marketing/measurement-store";
import prisma from "@/lib/prisma";
import { MeasurementEditorForm, MeasurementForm } from "./settings-form";

export default async function MeasurementPage() {
  const actor = await requireAuthenticatedActor();
  if (!(await canManageMeasurement(actor))) notFound();

  const platform = actorIsPlatform(actor);
  const [settings, editorId] = await Promise.all([getMeasurementSettings(), platform ? getMeasurementEditorId() : null]);
  const editor = editorId ? await prisma.user.findUnique({ where: { id: editorId }, select: { email: true } }) : null;

  return (
    <section className="mx-auto w-full max-w-3xl space-y-5 p-4 md:p-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Configuración de marketing</h1>
        <p className="mt-1 text-sm text-muted-foreground">Gestiona la medición de las páginas comerciales de Vercode.</p>
        <Link className="mt-2 inline-block text-sm underline underline-offset-4" href="/marketing/visitas">Ver informe de visitas</Link>
      </header>
      <MeasurementForm settings={settings} />
      <section className="space-y-2 rounded-lg border p-5">
        <h2 className="font-semibold">Google Ads y Meta</h2>
        <p className="text-sm text-muted-foreground">Vincula Google Ads desde la administración de GA4. En Meta, añade los parámetros UTM en los enlaces de los anuncios para identificar la campaña.</p>
        <code className="block wrap-break-word rounded bg-muted p-2 text-xs">utm_source=instagram&amp;utm_medium=paid_social&amp;utm_campaign=nombre-campana&amp;utm_content=nombre-anuncio</code>
      </section>
      {platform && <MeasurementEditorForm currentEmail={editor?.email ?? ""} />}
    </section>
  );
}
