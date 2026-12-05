import type { Metadata } from "next";
import {
  ArrowRight, BookOpenText, Building2, Check, Gamepad2, Gift,
  CircleDollarSign, MonitorPlay,
  ShieldCheck, Store, Users,
} from "lucide-react";

import { CardDemo } from "@/components/marketing/card-demo";
import { LeadForm } from "@/components/marketing/lead-form";
import { RedemptionLookup } from "@/components/marketing/redemption-lookup";
import { MarketingFooter } from "@/components/marketing/site-footer";
import { MarketingHeader } from "@/components/marketing/site-header";
import { OfferLink } from "@/components/marketing/offer-link";
import { marketingConfig } from "@/lib/marketing/config";
import { getMeasurementSettings } from "@/lib/marketing/measurement-store";

// La página sigue estática; la configuración de marketing (verificación de Meta) se relee cada hora.
export const revalidate = 3600;

const baseMetadata: Metadata = {
  title: "Vercode | Tarjetas regalo con tu marca y códigos de entretenimiento",
  description: marketingConfig.brand.description,
  alternates: { canonical: "/" },
  openGraph: {
    title: "Vercode para negocios",
    description: marketingConfig.brand.description,
    url: "/",
    siteName: "Vercode",
    locale: "es_CO",
    type: "website",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  try {
    const { metaDomainVerification } = await getMeasurementSettings();
    if (metaDomainVerification) return { ...baseMetadata, other: { "facebook-domain-verification": metaDomainVerification } };
  } catch {
    // Sin base disponible (p. ej. en el build) la página sale sin la etiqueta y se completa al revalidar.
  }
  return baseMetadata;
}

const howItWorks = [
  ["Solicita tu cuenta", "Cuéntanos sobre tu empresa y el equipo comercial revisará la solicitud."],
  ["Define tu operación", "Organiza usuarios y locales según la forma en que trabaja tu negocio."],
  ["Compra o activa", "Solicita códigos digitales o activa tarjetas con QR al momento de vender."],
  ["Entrega a tu cliente", "Comparte el código o permite que el comprador lo consulte desde su tarjeta."],
] as const;

const faqs = [
  ["¿Vercode vende al consumidor final?", "No. Vercode trabaja con empresas y comercios. La página de tarjeta existe para que el comprador consulte un producto que ya recibió de una tienda."],
  ["¿Qué ve una persona al escanear una tarjeta inactiva?", "Ve una indicación para contactar a la tienda. El código no se presenta mientras la tarjeta permanece inactiva."],
  ["¿Cómo funciona el saldo?", "Cada cuenta puede operar con saldo prepago o con crédito previamente aprobado, según sus condiciones comerciales."],
  ["¿La entrega siempre es inmediata?", "La entrega es automática cuando el producto está disponible. Si una solicitud requiere revisión o no tiene disponibilidad, el equipo brinda soporte."],
  ["¿Por qué importa la región del código?", "Los códigos pueden estar limitados a una región o país. La opción correcta debe coincidir con la cuenta en la que será canjeado."],
  ["¿Dónde opera Vercode?", "La operación pública disponible actualmente es Colombia."],
] as const;

export default function HomePage() {
  const catalog = marketingConfig.catalog.filter((item) => item.status === "available");

  return (
    <div className="marketing-page">
      <MarketingHeader />
      <main>
        <section className="marketing-hero">
          <div className="marketing-container grid items-center gap-10 py-10 lg:grid-cols-2 lg:py-20">
            <div>
              <h1 className="max-w-3xl text-balance text-4xl font-bold leading-[1.04] tracking-[-0.055em] text-[#12333a] sm:text-6xl">
                Tarjetas regalo con tu marca y códigos de entretenimiento.
              </h1>
              <p className="mt-7 max-w-2xl text-lg leading-8 text-[#466267]">
                Ofrece tarjetas con el nombre de tu tienda, en formato físico con QR o como código por correo. También puedes ofrecer tarjetas regalo de videojuegos y streaming según el catálogo disponible.
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <OfferLink href="#solicitar-cuenta" offer="store_account" className="marketing-button-primary">Solicitar cuenta <ArrowRight aria-hidden="true" className="size-4" /></OfferLink>
                <a href="#tarjetas" className="marketing-button-secondary">Ver tarjetas regalo</a>
              </div>
              <OfferLink href="/empresas" offer="rewards" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#244aa6] underline underline-offset-4">
                ¿Quieres regalar a un grupo? Explora Rewards para empresas <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
              </OfferLink>
            </div>
            <CardDemo />
          </div>
        </section>

        <section id="consultar-tarjeta" aria-label="Consultar tarjeta" className="scroll-mt-32 border-y border-[#dce5e2] bg-white py-5">
          <div className="marketing-container"><div className="max-w-xl"><RedemptionLookup /></div></div>
        </section>

        <section className="marketing-section bg-[#12333a] text-white">
          <div className="marketing-container grid gap-10 lg:grid-cols-2">
            <article id="tarjetas" className="scroll-mt-36 border-t border-white/30 py-6">
              <Gift aria-hidden="true" className="mb-5 size-8 text-[#a9bcff]" />
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Tarjetas regalo con tu marca</h2>
              <p className="mt-4 max-w-md leading-7 text-white/80">Tu cliente recibe una tarjeta física con QR o un código por correo, identificado con tu tienda. Acordamos contigo las condiciones de canje.</p>
              <OfferLink href="#solicitar-cuenta" offer="own_brand" selection={{ field: "interest", value: "Tarjetas con mi marca" }} className="marketing-button-secondary mt-6">Quiero tarjetas con mi marca</OfferLink>
            </article>
            <article id="entretenimiento" className="scroll-mt-36 border-t border-white/30 py-6">
              <div className="mb-5 flex gap-3 text-[#a9bcff]">
                <Gamepad2 aria-hidden="true" className="size-8" /><MonitorPlay aria-hidden="true" className="size-8" />
              </div>
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Tarjetas regalo de entretenimiento</h2>
              <p className="mt-4 max-w-md leading-7 text-white/80">Videojuegos y streaming. Confirmamos marcas, denominaciones, región o moneda y condiciones de canje antes de preparar tu pedido.</p>
              {catalog.length > 0 && (
                <ul className="mt-4 divide-y divide-white/20 border-y border-white/20">
                  {catalog.map((item) => (
                    <li key={`${item.name}-${item.regionOrCurrency ?? ""}-${item.denominations ?? ""}`} className="py-3 text-sm">
                      <p className="font-semibold">{item.name}</p>
                      {(item.regionOrCurrency || item.denominations) && <p className="mt-1 text-white/80">{[item.regionOrCurrency, item.denominations].filter(Boolean).join(" · ")}</p>}
                      <p className="mt-1 text-white/80">{item.redemption || "Consulta la región, denominaciones y condiciones de canje al cotizar."}</p>
                    </li>
                  ))}
                </ul>
              )}
              <OfferLink href="#solicitar-cuenta" offer="entertainment" selection={{ field: "interest", value: "Entretenimiento" }} className="marketing-button-secondary mt-6">Consultar catálogo</OfferLink>
            </article>
          </div>
        </section>

        <section id="como-funciona" className="marketing-section">
          <div className="marketing-container">
            <div className="marketing-section-heading"><h2>Una operación clara desde la primera venta.</h2><p>El proceso separa la apertura comercial de la operación diaria de tu equipo.</p></div>
            <ol className="mt-12 grid border-y border-[#cbd8d5] md:grid-cols-4">
              {howItWorks.map(([title, copy], index) => (
                <li key={title} className="border-b border-[#cbd8d5] py-7 md:border-b-0 md:border-r md:px-6 md:first:pl-0 md:last:border-r-0 md:last:pr-0">
                  <span className="text-sm font-semibold text-[#2457d6]">{index + 1}</span>
                  <h3 className="mt-7 text-xl font-semibold tracking-[-0.03em] text-[#12333a]">{title}</h3>
                  <p className="mt-3 text-sm leading-6 text-[#5c7377]">{copy}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="control" className="marketing-section">
          <div className="marketing-container grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
            <div className="marketing-section-heading lg:sticky lg:top-28 lg:self-start"><h2>Control para quien opera el negocio.</h2><p>La cuenta reúne las acciones comerciales y su trazabilidad sin quitarle protagonismo a tu tienda.</p></div>
            <div className="grid gap-px overflow-hidden rounded-2xl border border-[#cbd8d5] bg-[#cbd8d5] sm:grid-cols-2">
              {[
                [Users, "Usuarios y alcances", "Organiza quién administra y quién opera cada local."],
                [BookOpenText, "Historial operativo", "Consulta compras y activaciones realizadas por el equipo."],
                [CircleDollarSign, "Saldo y movimientos", "Revisa consumos, abonos y el balance de la cuenta."],
                [Store, "Operación por local", "Mantén contexto sobre dónde y por quién ocurre cada acción."],
              ].map(([Icon, title, copy]) => (
                <article key={String(title)} className="bg-white p-7 sm:p-9"><Icon aria-hidden="true" className="size-6 text-[#2457d6]" /><h3 className="mt-8 text-xl font-semibold tracking-[-0.03em] text-[#12333a]">{String(title)}</h3><p className="mt-3 text-sm leading-6 text-[#5c7377]">{String(copy)}</p></article>
              ))}
            </div>
          </div>
        </section>

        <section className="border-y border-[#dce5e2] bg-white py-12">
          <div className="marketing-container grid gap-7 md:grid-cols-3">
            {[
              [ShieldCheck, "Activación autorizada", "La tarjeta se activa desde una cuenta con acceso operativo."],
              [Check, "Trazabilidad", "Compras, activaciones y movimientos quedan disponibles para consulta."],
              [Building2, "Relación B2B", "Vercode abastece al comercio; no compite por la venta al consumidor."],
            ].map(([Icon, title, copy]) => (
              <div key={String(title)} className="flex gap-4"><Icon className="mt-1 size-5 shrink-0 text-[#2457d6]" aria-hidden="true" /><div><h3 className="font-semibold text-[#12333a]">{String(title)}</h3><p className="mt-2 text-sm leading-6 text-[#61777a]">{String(copy)}</p></div></div>
            ))}
          </div>
        </section>

        <section id="preguntas" className="marketing-section">
          <div className="marketing-container grid gap-12 lg:grid-cols-[0.7fr_1.3fr]">
            <div className="marketing-section-heading"><h2>Preguntas antes de abrir una cuenta.</h2><p>Respuestas concretas sobre el funcionamiento comercial y operativo.</p></div>
            <div className="divide-y divide-[#cbd8d5] border-y border-[#cbd8d5]">
              {faqs.map(([question, answer]) => (
                <details key={question} className="group py-5"><summary className="flex cursor-pointer list-none items-center justify-between gap-5 font-semibold text-[#12333a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2457d6]">{question}<span aria-hidden="true" className="text-xl text-[#2457d6] group-open:rotate-45">+</span></summary><p className="max-w-2xl pt-4 text-sm leading-7 text-[#5c7377]">{answer}</p></details>
              ))}
            </div>
          </div>
        </section>

        <section id="solicitar-cuenta" className="marketing-account-request marketing-section scroll-mt-20 bg-white">
          <div className="marketing-container">
            <div className="grid border-y border-[#cad7d4] lg:grid-cols-[0.82fr_1.18fr]">
              <div className="border-b border-[#cad7d4] py-12 lg:border-b-0 lg:border-r lg:py-16 lg:pr-16">
                <p className="text-sm font-semibold text-[#2457d6]">Cuenta comercial Vercode</p>
                <h2 className="mt-5 max-w-lg text-balance text-3xl font-semibold leading-[1.08] tracking-[-0.05em] text-[#12333a] sm:text-5xl">
                  Una cuenta preparada para tu forma de vender.
                </h2>
                <p className="mt-6 max-w-md leading-7 text-[#526a6e]">
                  Comparte los datos esenciales de tu comercio. Revisaremos tu operación, las categorías que buscas y la modalidad comercial adecuada.
                </p>

                <dl className="mt-12 max-w-md divide-y divide-[#dce5e2] border-y border-[#dce5e2]">
                  <div className="grid grid-cols-[7.5rem_1fr] gap-4 py-4">
                    <dt className="text-sm font-semibold text-[#12333a]">Revisión</dt>
                    <dd className="text-sm leading-6 text-[#61777a]">El equipo comercial valida la información de tu negocio.</dd>
                  </div>
                  <div className="grid grid-cols-[7.5rem_1fr] gap-4 py-4">
                    <dt className="text-sm font-semibold text-[#12333a]">Configuración</dt>
                    <dd className="text-sm leading-6 text-[#61777a]">Definimos catálogo, usuarios y condiciones para operar.</dd>
                  </div>
                </dl>

                <OfferLink href="/empresas" offer="rewards" className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-[#244aa6] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2457d6]">
                  ¿Necesitas regalos o incentivos corporativos? <ArrowRight aria-hidden="true" className="size-4" />
                </OfferLink>
              </div>

              <div className="py-12 lg:py-16 lg:pl-16">
                <div className="mb-9 flex items-end justify-between gap-6 border-b border-[#dce5e2] pb-5">
                  <div>
                    <h3 className="text-xl font-semibold tracking-[-0.025em] text-[#12333a]">Datos de tu negocio</h3>
                    <p className="mt-2 text-sm leading-6 text-[#61777a]">Usaremos esta información únicamente para contactarte.</p>
                  </div>
                  <span className="hidden shrink-0 text-xs text-[#718487] sm:block">Colombia</span>
                </div>
                <LeadForm />
              </div>
            </div>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
