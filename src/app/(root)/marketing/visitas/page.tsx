import Link from "next/link";
import { notFound } from "next/navigation";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireAuthenticatedActor } from "@/lib/auth/actor";
import { canManageMeasurement } from "@/lib/marketing/measurement-access";
import { getMeasurementSettings } from "@/lib/marketing/measurement-store";
import { getDailyMarketingVisits } from "@/lib/marketing/visit-store";

const format = new Intl.NumberFormat("es-CO");
const path = "/marketing/visitas";

export default async function DailyVisitsPage({ searchParams }: { searchParams: Promise<{ fecha?: string }> }) {
  const actor = await requireAuthenticatedActor();
  if (!(await canManageMeasurement(actor))) notFound();

  const { fecha } = await searchParams;
  const [report, settings] = await Promise.all([getDailyMarketingVisits(fecha), getMeasurementSettings()]);
  const metrics = [
    ["Vistas", report.views, "Cada apertura de una página comercial."],
    ["Visitantes únicos", report.visitors, "Navegadores distintos durante el día."],
    ["Nuevos", report.newVisitors, "Primera visita medida de ese navegador."],
    ["Recurrentes", report.returningVisitors, "Con visitas medidas en días anteriores."],
    ["Con sesión iniciada", report.signedInVisitors, "Navegadores con una cuenta de Vercode autenticada."],
    ["Cuentas creadas", report.newAccounts, "Altas en el portal durante el día."],
    ["Solicitudes recibidas", report.leads, "Formularios guardados en Postgres."],
  ] as const;

  return (
    <section className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Visitas diarias</h1>
          <p className="mt-1 text-sm text-muted-foreground">Páginas comerciales de Vercode · Hora de Bogotá</p>
        </div>
        <Link href="/marketing/configuracion" className={buttonVariants({ variant: "outline" })}>Configuración de marketing</Link>
      </header>

      <form action={path} className="flex flex-wrap items-end gap-3">
        <label className="space-y-1 text-sm"><span>Fecha</span><Input name="fecha" type="date" defaultValue={report.day} max={report.today} required /></label>
        <Button type="submit">Ver día</Button>
        {report.day !== report.today && <Link href={path} className={buttonVariants({ variant: "ghost" })}>Hoy</Link>}
      </form>

      {!settings.enabled && <p className="rounded-md border border-dashed p-3 text-sm">Activa la medición en Configuración de marketing para empezar a registrar visitas.</p>}
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.map(([label, count, description]) => (
          <div key={label} className="rounded-lg border bg-card p-4">
            <dt className="text-sm font-medium">{label}</dt>
            <dd className="mt-1 text-3xl font-semibold tabular-nums">{format.format(count)}</dd>
            <dd className="mt-1 text-xs text-muted-foreground">{description}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-muted-foreground">Las visitas se cuentan desde la activación del módulo y requieren consentimiento analítico. Un visitante con sesión iniciada también puede ser nuevo o recurrente.</p>

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_2fr]">
        <section className="rounded-lg border bg-card">
          <h2 className="px-4 pt-4 font-semibold">Páginas visitadas</h2>
          <Table>
            <TableHeader><TableRow><TableHead>Página</TableHead><TableHead className="text-right">Vistas</TableHead></TableRow></TableHeader>
            <TableBody>
              {["/", "/empresas"].map((page) => <TableRow key={page}>
                <TableCell>{page === "/" ? "Inicio" : "Empresas"}</TableCell>
                <TableCell className="text-right tabular-nums">{format.format(report.pages.find((row) => row.page === page)?._count._all ?? 0)}</TableCell>
              </TableRow>)}
            </TableBody>
          </Table>
        </section>

        <section className="rounded-lg border bg-card">
          <h2 className="px-4 pt-4 font-semibold">Principales fuentes y campañas</h2>
          <Table>
            <TableHeader><TableRow><TableHead>Fuente</TableHead><TableHead>Medio</TableHead><TableHead>Campaña</TableHead><TableHead className="text-right">Vistas</TableHead></TableRow></TableHeader>
            <TableBody>
              {report.channels.length === 0 && <TableRow><TableCell colSpan={4} className="py-6 text-center text-muted-foreground">No se registraron visitas para este día.</TableCell></TableRow>}
              {report.channels.map((row) => <TableRow key={JSON.stringify([row.source, row.medium, row.campaign])}>
                <TableCell className="max-w-36 whitespace-normal wrap-break-word">{row.source ?? "Sin atribución"}</TableCell>
                <TableCell className="max-w-36 whitespace-normal wrap-break-word">{row.medium ?? "—"}</TableCell>
                <TableCell className="max-w-52 whitespace-normal wrap-break-word">{row.campaign ?? "—"}</TableCell>
                <TableCell className="text-right tabular-nums">{format.format(row._count._all)}</TableCell>
              </TableRow>)}
            </TableBody>
          </Table>
        </section>
      </div>
    </section>
  );
}
