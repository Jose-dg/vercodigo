import type { Metadata } from "next";

import { Badge } from "@/components/brand/badge";
import { BrandFooter } from "@/components/brand/brand-footer";
import { BrandHeader } from "@/components/brand/brand-header";
import { BrandStrip } from "@/components/brand/brand-strip";
import { ButtonLink } from "@/components/brand/button";
import { CalEmbed } from "@/components/brand/cal-embed";
import { GiftCard } from "@/components/brand/gift-card";
import { InvestmentCalculator } from "@/components/brand/investment-calculator";
import { OrganizationJsonLd } from "@/components/brand/json-ld";
import { LeadForm } from "@/components/brand/lead-form";
import { QrPattern } from "@/components/brand/qr-pattern";
import { Section } from "@/components/brand/section";
import { WhatsAppButton } from "@/components/brand/whatsapp-button";
import { whatsappNumber } from "@/lib/marketing/config";
import { landingMetadata, landingSettings } from "@/lib/marketing/seo";

// Estática; agenda, calendario y verificación de Meta (BD) se releen cada hora o al guardar la configuración.
export const revalidate = 3600;

export function generateMetadata(): Promise<Metadata> {
  return landingMetadata({
    path: "/empresas",
    title: "Regalos digitales para empleados | Vercode",
    description: "Regalos para todo tu equipo, entregados por email en minutos. Cada persona elige su regalo: streaming, movilidad, videojuegos y más. Sin logística ni bodegas.",
  });
}

const problems = [
  ["Antes", "Comprar, guardar y repartir regalos físicos en cada sede. Tallas, gustos y personas que no estaban ese día."],
  ["Con Vercode", "Cada persona recibe su regalo por email en minutos y elige entre varias marcas. Sin bodegas, sin envíos y sin regalos que nadie usa."],
] as const;

const steps = [
  ["Defines el regalo", "Eliges el valor por persona, la fecha y las marcas entre las que podrán elegir."],
  ["Compartes la lista", "Nos envías los correos de los destinatarios. Confirmamos región y condiciones de canje."],
  ["Cada persona elige", "Reciben el regalo por email en minutos. Tú ves qué entregas se completaron y cuáles requieren atención."],
] as const;

const dates = [
  "Día de la Mujer · 8 de marzo",
  "Día de la Madre · 9 de mayo",
  "Prima de mitad de año · junio",
  "Día del Padre · 20 de junio",
  "Amor y Amistad · 18 de septiembre",
  "Prima de fin de año · diciembre",
  "Navidad · diciembre",
  "Cumpleaños · todo el año",
] as const;

export default async function CompaniesPage() {
  const { calcomLink, wellbeingCalendarUrl } = await landingSettings();
  const meetingHref = "#agendar";

  return (
    <>
      <OrganizationJsonLd />
      <BrandHeader cta={<ButtonLink href={meetingHref} variant="primary">Agendar reunión</ButtonLink>} />
      <main>
        <Section innerClassName="grid items-center gap-vc-12 md:grid-cols-[1.1fr_0.9fr]">
          <div>
            <Badge variant="neutral">Bienestar 2027</Badge>
            <h1 className="vc-display mt-vc-4 max-w-2xl text-balance text-vc-ink">Regalos para todo tu equipo, entregados por email en minutos</h1>
            <p className="vc-body mt-vc-4 max-w-xl text-vc-ink-muted">Sin logística ni bodegas. Cada persona elige su regalo.</p>
            <div className="mt-vc-6 flex flex-col gap-vc-4 sm:flex-row">
              <ButtonLink href={meetingHref} variant="primary">Agendar reunión</ButtonLink>
              <ButtonLink href="#calculadora" variant="secondary">Calcular inversión</ButtonLink>
            </div>
          </div>
          <div aria-hidden="true" className="relative mx-auto grid w-full max-w-md gap-vc-4">
            <GiftCard fill="brand" label="Streaming" code="854D DSF2" className="relative z-30 w-4/5" />
            <GiftCard fill="accent" label="Movilidad" caption="Elige tu regalo" className="relative z-20 ml-auto w-4/5 -mt-vc-6" />
            <GiftCard fill="brand-soft" label="Videojuegos" caption="Entregado por email" showQr={false} className="relative z-10 w-4/5 -mt-vc-6" />
            <QrPattern color="brand" className="absolute -right-2 bottom-0 hidden size-16 md:block" />
          </div>
        </Section>

        <Section aria-labelledby="problema" className="pt-0 md:pt-0">
          <h2 id="problema" className="vc-h1 text-vc-ink">Regalar a cientos de personas no debería ser un proyecto de logística</h2>
          <div className="mt-vc-6 grid gap-vc-4 md:grid-cols-2">
            {problems.map(([label, copy], index) => (
              <div key={label} className={index === 1 ? "rounded-vc-lg border-2 border-vc-brand bg-vc-surface-raised p-vc-6" : "rounded-vc-lg border border-vc-line bg-vc-surface-raised p-vc-6"}>
                <span className={index === 1 ? "vc-label text-vc-brand" : "vc-label text-vc-ink-muted"}>{label}</span>
                <p className="vc-body mt-vc-2 text-vc-ink">{copy}</p>
              </div>
            ))}
          </div>
          <h3 className="vc-h2 mt-vc-12 text-vc-ink">Cómo funciona</h3>
          <ol className="mt-vc-4 grid gap-vc-4 md:grid-cols-3">
            {steps.map(([title, copy], index) => (
              <li key={title} className="rounded-vc-lg border border-vc-line bg-vc-surface-raised p-vc-6">
                <span className="vc-label text-vc-brand">Paso {index + 1}</span>
                <h4 className="vc-h2 mt-vc-2 text-vc-ink">{title}</h4>
                <p className="vc-body mt-vc-2 text-vc-ink-muted">{copy}</p>
              </li>
            ))}
          </ol>
        </Section>

        <Section tone="soft" aria-labelledby="catalogo">
          <h2 id="catalogo" className="vc-h1 text-vc-ink">Un catálogo para que cada persona elija</h2>
          <p className="vc-body mt-vc-2 max-w-2xl text-vc-ink-muted">Confirmamos disponibilidad, región y condiciones de canje de cada marca antes de tu campaña.</p>
          <BrandStrip brands={["Netflix", "Disney+", "Uber", "Deezer", "Win Sports", "Free Fire", "Pines de energía"]} className="mt-vc-6" />
        </Section>

        <Section id="calculadora" aria-labelledby="calculadora-titulo" className="scroll-mt-vc-6" innerClassName="grid gap-vc-12 md:grid-cols-[0.8fr_1.2fr]">
          <div>
            <h2 id="calculadora-titulo" className="vc-h1 text-vc-ink">Calcula tu inversión</h2>
            <p className="vc-body mt-vc-4 text-vc-ink-muted">Multiplica el número de personas por el valor del regalo para tener una referencia de presupuesto.</p>
          </div>
          <InvestmentCalculator />
        </Section>

        <Section aria-labelledby="fechas" className="pt-0 md:pt-0">
          <h2 id="fechas" className="vc-h1 text-vc-ink">Fechas clave 2027</h2>
          <p className="vc-body mt-vc-2 text-vc-ink-muted">Planea con tiempo los momentos en los que tu equipo espera un detalle.</p>
          <ul className="mt-vc-6 flex flex-wrap gap-vc-2">
            {dates.map((date) => <li key={date}><Badge variant="neutral">{date}</Badge></li>)}
          </ul>
        </Section>

        <Section aria-labelledby="piloto" className="pt-0 md:pt-0">
          <div className="rounded-vc-lg border-2 border-vc-brand bg-vc-surface-raised p-vc-6 md:p-vc-12">
            <span className="vc-label text-vc-brand">Piloto</span>
            <h2 id="piloto" className="vc-h1 mt-vc-2 max-w-2xl text-vc-ink">Empieza con un área o una fecha</h2>
            <p className="vc-body mt-vc-4 max-w-2xl text-vc-ink-muted">
              Prueba con un equipo o una celebración. Al cierre te compartimos el reporte de redención de la campaña y, con esos datos, decides si la amplías.
            </p>
            <ButtonLink href={meetingHref} variant="primary" className="mt-vc-6">Agendar reunión</ButtonLink>
          </div>
        </Section>

        <Section id="agendar" tone="soft" aria-labelledby="agendar-titulo" className="scroll-mt-vc-6" innerClassName="grid gap-vc-12 md:grid-cols-2">
          <div>
            <h2 id="agendar-titulo" className="vc-h1 text-vc-ink">Agenda una reunión</h2>
            <p className="vc-body mt-vc-4 text-vc-ink-muted">Conversemos sobre tu equipo, las fechas y el presupuesto. Te proponemos un piloto a tu medida.</p>
            {calcomLink && <div className="mt-vc-6"><CalEmbed calLink={calcomLink} /></div>}
          </div>
          <div className="rounded-vc-lg border border-vc-line bg-vc-surface-raised p-vc-6">
            <h3 className="vc-h2 text-vc-ink">{calcomLink ? "¿Prefieres que te contactemos?" : "Déjanos tus datos"}</h3>
            <p className="vc-small mt-vc-2 text-vc-ink-muted">Te escribimos para acordar la reunión.</p>
            <div className="mt-vc-6"><LeadForm form="company" whatsappPhone={whatsappNumber} /></div>
          </div>
        </Section>

        {wellbeingCalendarUrl && (
          <Section aria-labelledby="calendario" innerClassName="grid gap-vc-12 md:grid-cols-[0.8fr_1.2fr]">
            <div>
              <span className="vc-label text-vc-brand">Recurso gratuito</span>
              <h2 id="calendario" className="vc-h1 mt-vc-2 text-vc-ink">Calendario de bienestar 2027</h2>
              <p className="vc-body mt-vc-4 text-vc-ink-muted">Las fechas del año para reconocer a tu equipo, listas para tu planeación.</p>
            </div>
            <div className="rounded-vc-lg border border-vc-line bg-vc-surface-raised p-vc-6">
              <LeadForm form="resource" downloadUrl={wellbeingCalendarUrl} whatsappPhone={whatsappNumber} />
            </div>
          </Section>
        )}

        <Section theme="dark" aria-labelledby="cta-final" innerClassName="flex flex-col items-start gap-vc-6 md:flex-row md:items-center md:justify-between">
          <h2 id="cta-final" className="vc-h1 max-w-xl text-vc-ink">Planea los regalos de tu equipo para 2027</h2>
          <div className="flex flex-col gap-vc-4 sm:flex-row">
            <ButtonLink href={meetingHref} variant="action">Agendar reunión</ButtonLink>
            {whatsappNumber && <WhatsAppButton phone={whatsappNumber} audience="companies" placement="empresas_closing" variant="secondary" fallbackHref={meetingHref} />}
          </div>
        </Section>
      </main>
      <BrandFooter />
    </>
  );
}
