import type { Prisma } from "@prisma/client";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { actorIsPlatform, requireAuthenticatedActor } from "@/lib/auth/actor";
import { getMeasurementSettings } from "@/lib/marketing/measurement-store";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

const PATH = "/admin/solicitudes";
const PAGE_SIZE = 25;
const dateFormat = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota",
});
const selectClass = "h-9 w-full rounded-md border border-input bg-background px-3 text-sm";

type Filters = { from?: string; to?: string; audience?: string; source?: string; ref?: string; page?: string };

const CHANNEL_LABELS = { form: "Formulario", whatsapp: "WhatsApp", resource: "Descarga" } as const;

function localDay(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(`${value}T00:00:00-05:00`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return undefined;
  return date;
}

function externalDomain(referrer: string | null) {
  if (!referrer) return null;
  try {
    const host = new URL(referrer).hostname;
    return host && host !== "vercode.me" && !host.endsWith(".vercode.me") ? host : null;
  } catch {
    return null;
  }
}

function analyticsReportUrl(property: string) {
  return property
    ? `https://analytics.google.com/analytics/web/#/p${property}/reports/explorer?reportId=traffic-acquisition-v2`
    : null;
}

export default async function MarketingLeadsPage({ searchParams }: { searchParams: Promise<Filters> }) {
  if (!actorIsPlatform(await requireAuthenticatedActor())) notFound();

  const params = await searchParams;
  const from = localDay(params.from);
  const to = localDay(params.to);
  const until = to && new Date(to.getTime() + 86_400_000);
  const audience = params.audience === "stores" || params.audience === "companies" ? params.audience : undefined;
  const source = typeof params.source === "string" ? params.source.trim().slice(0, 120) : "";
  const ref = typeof params.ref === "string" ? params.ref.trim().toUpperCase().slice(0, 4) : "";
  const page = typeof params.page === "string" && /^\d{1,6}$/.test(params.page) ? Math.max(1, Number(params.page)) : 1;
  const sourceIsExternalHost = /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(source) && externalDomain(`https://${source}`);

  const where: Prisma.MarketingLeadWhereInput = {
    audience,
    refCode: ref ? { startsWith: ref } : undefined,
    submittedAt: from || until ? { gte: from, lt: until } : undefined,
    OR: source ? [
      { utmSource: { equals: source, mode: "insensitive" } },
      ...(sourceIsExternalHost ? ["https", "http"].flatMap((protocol) => ["/", ":"].map((suffix): Prisma.MarketingLeadWhereInput => ({
        utmSource: null,
        referrer: { startsWith: `${protocol}://${source}${suffix}`, mode: "insensitive" },
      }))) : []),
    ] : undefined,
  };

  const [rows, measurement] = await Promise.all([
    prisma.marketingLead.findMany({
      where,
      orderBy: [{ submittedAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE + 1,
    }),
    getMeasurementSettings(),
  ]);
  const reportUrl = analyticsReportUrl(measurement.propertyId);

  function pageUrl(target: number) {
    const query = new URLSearchParams({ page: String(target) });
    if (from && params.from) query.set("from", params.from);
    if (to && params.to) query.set("to", params.to);
    if (audience) query.set("audience", audience);
    if (source) query.set("source", source);
    if (ref) query.set("ref", ref);
    return `${PATH}?${query}`;
  }

  return (
    <section className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/admin" className="text-sm text-muted-foreground hover:underline">Administración</Link>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Solicitudes de cuenta</h1>
        </div>
        {reportUrl && <a className={buttonVariants({ variant: "outline" })} href={reportUrl} target="_blank" rel="noreferrer">Adquisición en GA4</a>}
      </header>

      <form action={PATH} className="flex flex-wrap items-end gap-3">
        <label className="space-y-1 text-sm">Desde<Input name="from" type="date" defaultValue={from ? params.from : ""} /></label>
        <label className="space-y-1 text-sm">Hasta<Input name="to" type="date" defaultValue={to ? params.to : ""} /></label>
        <label className="space-y-1 text-sm">Audiencia
          <select name="audience" defaultValue={audience ?? ""} className={selectClass}>
            <option value="">Todas</option><option value="stores">Tiendas</option><option value="companies">Empresas</option>
          </select>
        </label>
        <label className="space-y-1 text-sm">Fuente<Input name="source" defaultValue={source} maxLength={120} placeholder="google o dominio" /></label>
        <label className="space-y-1 text-sm">Ref. WhatsApp<Input name="ref" defaultValue={ref} maxLength={4} placeholder="7KQ2" className="w-24 uppercase" /></label>
        <Button type="submit">Filtrar</Button>
        <Link href={PATH} className={buttonVariants({ variant: "ghost" })}>Limpiar</Link>
      </form>

      <div className="rounded-md border bg-background">
        <Table>
          <TableHeader><TableRow>
            <TableHead>Fecha</TableHead><TableHead>Empresa</TableHead><TableHead>Contacto</TableHead>
            <TableHead>Audiencia</TableHead><TableHead>Canal</TableHead><TableHead>Origen</TableHead><TableHead>Detalle</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {rows.length === 0 && <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
              No hay solicitudes para estos filtros.
            </TableCell></TableRow>}
            {rows.slice(0, PAGE_SIZE).map((lead) => (
              <TableRow key={lead.id} className="align-top">
                <TableCell>{dateFormat.format(lead.submittedAt)}</TableCell>
                <TableCell className="max-w-56 whitespace-normal wrap-break-word font-medium">{lead.companyName || "—"}</TableCell>
                <TableCell className="max-w-64 whitespace-normal wrap-break-word">
                  {lead.name || "Sin nombre"}<span className="block text-muted-foreground">{lead.workEmail || lead.whatsapp || "—"}</span>
                </TableCell>
                <TableCell>{lead.audience === "stores" ? "Tiendas" : "Empresas"}</TableCell>
                <TableCell>
                  {CHANNEL_LABELS[lead.channel]}
                  {lead.refCode && <span className="block font-mono text-muted-foreground">ref {lead.refCode}</span>}
                </TableCell>
                <TableCell className="max-w-56 whitespace-normal wrap-break-word">
                  {lead.utmSource || externalDomain(lead.referrer) || "Sin atribución"}
                  {lead.utmCampaign && <span className="block text-muted-foreground">{lead.utmCampaign}</span>}
                </TableCell>
                <TableCell>
                  <details className="min-w-24 max-w-80 whitespace-normal">
                    <summary className="cursor-pointer underline underline-offset-4">Ver detalle<span className="sr-only"> de {lead.companyName || lead.name || lead.refCode || "la solicitud"}</span></summary>
                    <dl className="mt-3 space-y-2 wrap-break-word">
                      {[
                        ["Cargo", lead.role], ["WhatsApp", lead.whatsapp], ["Ciudad", lead.city], ["Tipo de negocio", lead.businessType],
                        ["Destinatarios", lead.recipientCountRange], ["Mensaje", lead.message],
                        ["Consentimiento comercial", lead.consent ? "Aceptado" : "Sin registrar"],
                        ["Página de llegada", lead.landingPath], ["Referencia", lead.referrer],
                        ["UTM fuente", lead.utmSource], ["UTM medio", lead.utmMedium],
                        ["UTM campaña", lead.utmCampaign], ["UTM contenido", lead.utmContent],
                      ].map(([label, value]) => <div key={label}><dt className="font-medium">{label}</dt><dd className="whitespace-pre-wrap text-muted-foreground">{value || "—"}</dd></div>)}
                    </dl>
                  </details>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {(page > 1 || rows.length > PAGE_SIZE) && <nav aria-label="Paginación de solicitudes" className="flex items-center justify-end gap-2">
        {page > 1 && <Link href={pageUrl(page - 1)} className={buttonVariants({ variant: "outline" })}>Anterior</Link>}
        <span className="px-2 text-sm text-muted-foreground">Página {page}</span>
        {rows.length > PAGE_SIZE && <Link href={pageUrl(page + 1)} className={buttonVariants({ variant: "outline" })}>Siguiente</Link>}
      </nav>}
    </section>
  );
}
