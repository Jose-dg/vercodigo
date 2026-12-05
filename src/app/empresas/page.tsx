import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, MessageCircle, QrCode } from "lucide-react";

import { LeadForm } from "@/components/marketing/lead-form";
import { MarketingFooter } from "@/components/marketing/site-footer";
import { MarketingHeader } from "@/components/marketing/site-header";
import { OfferLink } from "@/components/marketing/offer-link";
import { RewardsDemo } from "@/components/marketing/rewards-demo";
import { marketingConfig } from "@/lib/marketing/config";
import { rewardsCases } from "@/lib/marketing/rewards-cases";
import { WhatsAppLink } from "@/components/marketing/whatsapp-link";

export const metadata: Metadata = {
  title: "Rewards para empresas | Vercode",
  description: "Códigos digitales y tarjetas con QR para reconocimientos, incentivos y campañas empresariales.",
  alternates: { canonical: "/empresas" },
  openGraph: {
    title: "Rewards para empresas | Vercode",
    description: "Gestiona regalos e incentivos digitales desde una solicitud comercial.",
    url: "/empresas",
    siteName: "Vercode",
    locale: "es_CO",
    type: "website",
  },
};

const process = [
  ["Confirma el regalo", "Revisamos marcas, región y disponibilidad para la cantidad que necesitas."],
  ["Coordina la entrega", "Acordamos la fecha, el formato y cómo recibir la lista de destinatarios cuando corresponda."],
  ["Consulta el resultado", "Revisa qué envíos se completaron, cuáles siguen en proceso y cuáles requieren atención."],
] as const;

const questions = [
  ["¿Cómo sé si el código funciona para mis destinatarios?", "Antes de cotizar confirmamos la región, moneda y condiciones de canje del beneficio."],
  ["¿Qué datos necesito para cotizar?", "Indica la cantidad aproximada, la fecha y el tipo de regalo que tienes en mente. Si ya tienes presupuesto por persona, puedes compartirlo."],
  ["¿Qué pasa si una entrega queda pendiente?", "El equipo revisa el estado de la entrega y coordina contigo cómo resolver la novedad."],
] as const;

export default function CompaniesPage() {
  return (
    <div className="marketing-page">
      <MarketingHeader companies />
      <main>
        <section className="marketing-hero">
          <div className="marketing-container grid gap-10 py-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:py-20">
            <div>
              <h1 className="max-w-3xl text-balance text-4xl font-bold leading-[1.04] tracking-[-0.055em] text-[#12333a] sm:text-6xl">
                Regala a tus empleados, clientes y usuarios.
              </h1>
              <p className="mt-7 max-w-2xl text-lg leading-8 text-[#466267]">
                Entrega tarjetas regalo con tu marca o códigos de entretenimiento. Te ayudamos a elegir el formato y coordinar la entrega para cada persona.
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <OfferLink href="#solicitud-empresas" offer="rewards_quote" className="marketing-button-primary">Solicitar cotización <ArrowRight aria-hidden="true" className="size-4" /></OfferLink>
                <a href="#demo-rewards" className="marketing-button-secondary">Ver cómo se entrega</a>
              </div>
              <p className="mt-4 text-sm text-[#526a6e]">Disponibilidad según región, cantidad y fecha.</p>
            </div>
            <RewardsDemo />
          </div>
        </section>

        <section className="marketing-section bg-white">
          <div className="marketing-container">
            <div className="marketing-section-heading"><h2>¿A quién quieres premiar?</h2></div>
            <div className="mt-8 divide-y divide-[#cbd8d5] border-y border-[#cbd8d5]">
              {rewardsCases.map((item) => (
                <article key={item.id} className="grid gap-3 py-7 md:grid-cols-[0.8fr_2fr_auto] md:items-center md:gap-8">
                  <p className="text-sm font-semibold text-[#244aa6]">{item.label}</p>
                  <div><h3 className="text-xl font-semibold">{item.heading}</h3><p className="mt-2 max-w-xl leading-6 text-[#526a6e]">{item.description}</p></div>
                  <OfferLink href="#solicitud-empresas" offer={item.id} selection={{ field: "campaign", value: item.label }} className="marketing-button-secondary justify-self-start" aria-label={`Cotizar este caso: ${item.label}`}>Cotizar este caso</OfferLink>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="marketing-section">
          <div className="marketing-container grid gap-10 lg:grid-cols-2">
            <div>
              <div className="marketing-section-heading"><h2>Del pedido a la entrega</h2></div>
              <ol className="mt-7 space-y-5">
                {process.map(([title, copy], index) => <li key={title} className="flex gap-4"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#e7edf9] font-semibold text-[#244aa6]">{index + 1}</span><div><h3 className="font-semibold">{title}</h3><p className="mt-1 text-sm leading-6 text-[#526a6e]">{copy}</p></div></li>)}
              </ol>
            </div>
            <div className="rounded-2xl bg-[#12333a] p-6 text-white sm:p-9">
              <QrCode aria-hidden="true" className="size-9 text-[#a9bcff]" />
              <h3 className="mt-5 text-2xl font-semibold">¿Prefieres entregar una tarjeta física?</h3>
              <p className="mt-3 max-w-md leading-7 text-white/80">Coordina tarjetas con QR para entregar en persona. Quien recibe una tarjeta activada puede consultar su código desde el QR.</p>
              <Link href="/#demo-tarjetas" className="marketing-button-secondary mt-6">Ver demo de tarjeta con QR</Link>
              <Link href="/#entretenimiento" className="mt-4 block w-fit text-sm font-semibold text-white underline underline-offset-4">Ver tarjetas de entretenimiento</Link>
            </div>
          </div>
        </section>

        <section aria-labelledby="preguntas-rewards" className="border-y border-[#dce5e2] bg-white py-10">
          <div className="marketing-container grid gap-5 lg:grid-cols-[0.85fr_1.15fr]">
            <h2 id="preguntas-rewards" className="text-2xl font-semibold">Antes de cotizar</h2>
            <div className="divide-y divide-[#cbd8d5] border-y border-[#cbd8d5]">
              {questions.map(([question, answer]) => <details key={question} className="py-4"><summary className="cursor-pointer font-semibold">{question}</summary><p className="mt-3 text-sm leading-6 text-[#526a6e]">{answer}</p></details>)}
            </div>
          </div>
        </section>

        <section id="solicitud-empresas" className="marketing-section scroll-mt-28 bg-[#e7edf9]">
          <div className="marketing-container grid gap-12 lg:grid-cols-[0.72fr_1.28fr]">
            <div>
              <h2 className="text-3xl font-semibold tracking-[-0.045em] text-[#12333a] sm:text-5xl">Cotiza tu campaña</h2>
              <p className="mt-5 leading-7 text-[#526a6e]">Revisaremos cantidad, fecha y catálogo disponible antes de confirmar una propuesta. Puedes compartir la lista de destinatarios al coordinar la entrega.</p>
              {marketingConfig.contact.whatsappUrl.startsWith("https://") && <WhatsAppLink href={marketingConfig.contact.whatsappUrl} placement="empresas_contact" className="marketing-button-secondary mt-6"><MessageCircle aria-hidden="true" className="size-4" /> Escribir por WhatsApp</WhatsAppLink>}
            </div>
            <div className="rounded-2xl bg-white p-6 shadow-[0_24px_70px_rgba(18,51,58,0.09)] sm:p-9"><LeadForm audience="companies" /></div>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
