import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight, BookOpenText, Building2, Check, CircleDollarSign, Gamepad2, Gift, MonitorPlay, ShieldCheck, Store, Users,
} from "lucide-react";

import { BrandFooter } from "@/components/brand/brand-footer";
import { BrandHeader } from "@/components/brand/brand-header";
import { ButtonLink } from "@/components/brand/button";
import { Faq } from "@/components/brand/faq";
import { GiftCard } from "@/components/brand/gift-card";
import { OrganizationJsonLd } from "@/components/brand/json-ld";
import { LeadForm } from "@/components/brand/lead-form";
import { QrPattern } from "@/components/brand/qr-pattern";
import { RedemptionLookup } from "@/components/brand/redemption-lookup";
import { Section } from "@/components/brand/section";
import { marketingConfig, whatsappNumber } from "@/lib/marketing/config";
import { landingMetadata } from "@/lib/marketing/seo";

// La página sigue estática; la configuración de marketing (verificación de Meta) se relee cada hora.
export const revalidate = 3600;

export function generateMetadata(): Promise<Metadata> {
  return landingMetadata({
    path: "/",
    title: "Vercode | Tarjetas regalo con tu marca y códigos de entretenimiento",
    description: marketingConfig.brand.description,
  });
}

const howItWorks = [
  ["Solicita tu cuenta", "Cuéntanos sobre tu negocio y el equipo comercial revisará la solicitud."],
  ["Define tu operación", "Organiza usuarios y locales según la forma en que trabaja tu negocio."],
  ["Compra o activa", "Solicita códigos digitales o activa tarjetas con QR al momento de vender."],
  ["Entrega a tu cliente", "Comparte el código o permite que el comprador lo consulte desde su tarjeta."],
] as const;

const control = [
  [Users, "Usuarios y alcances", "Organiza quién administra y quién opera cada local."],
  [BookOpenText, "Historial operativo", "Consulta compras y activaciones realizadas por el equipo."],
  [CircleDollarSign, "Saldo y movimientos", "Revisa consumos, abonos y el balance de la cuenta."],
  [Store, "Operación por local", "Mantén contexto sobre dónde y por quién ocurre cada acción."],
] as const;

const trust = [
  [ShieldCheck, "Activación autorizada", "La tarjeta se activa desde una cuenta con acceso operativo."],
  [Check, "Trazabilidad", "Compras, activaciones y movimientos quedan disponibles para consulta."],
  [Building2, "Relación B2B", "Vercode abastece al comercio; no compite por la venta al consumidor."],
] as const;

const faqs = [
  ["¿Vercode vende al consumidor final?", "No. Vercode trabaja con empresas y comercios. La página de tarjeta existe para que el comprador consulte un producto que ya recibió de una tienda."],
  ["¿Qué ve una persona al escanear una tarjeta inactiva?", "Ve una indicación para contactar a la tienda. El código no se presenta mientras la tarjeta permanece inactiva."],
  ["¿Cómo funciona el saldo?", "Cada cuenta puede operar con saldo prepago o con crédito previamente aprobado, según sus condiciones comerciales. Sin inventario: compras solo lo que vendes."],
  ["¿La entrega siempre es inmediata?", "La entrega es automática cuando el producto está disponible. Si una solicitud requiere revisión o no tiene disponibilidad, el equipo brinda soporte."],
  ["¿Por qué importa la región del código?", "Los códigos pueden estar limitados a una región o país. La opción correcta debe coincidir con la cuenta en la que será canjeado."],
  ["¿Dónde opera Vercode?", "La operación pública disponible actualmente es Colombia."],
] as const;

export default function HomePage() {
  const catalog = marketingConfig.catalog.filter((item) => item.status === "available");

  return (
    <>
      <OrganizationJsonLd />
      <BrandHeader cta={
        <div className="flex items-center gap-vc-4">
          <Link href={marketingConfig.urls.login} className="vc-focus vc-small hidden font-bold text-vc-ink underline-offset-4 hover:underline sm:inline">Iniciar sesión</Link>
          <ButtonLink href="#solicitar-cuenta" variant="primary">Solicitar cuenta</ButtonLink>
        </div>
      } />
      <main>
        <Section innerClassName="grid items-center gap-vc-12 md:grid-cols-[1.1fr_0.9fr]">
          <div>
            <h1 className="vc-display max-w-2xl text-balance text-vc-ink">Tarjetas regalo con tu marca y códigos de entretenimiento.</h1>
            <p className="vc-body mt-vc-4 max-w-xl text-vc-ink-muted">
              Ofrece tarjetas con el nombre de tu tienda, en formato físico con QR o como código por correo. También puedes ofrecer tarjetas regalo de videojuegos y streaming según el catálogo disponible.
            </p>
            <div className="mt-vc-6 flex flex-col gap-vc-4 sm:flex-row">
              <ButtonLink href="#solicitar-cuenta" variant="primary">Solicitar cuenta <ArrowRight aria-hidden="true" className="size-4" /></ButtonLink>
              <ButtonLink href="#tarjetas" variant="secondary">Ver tarjetas regalo</ButtonLink>
            </div>
            <Link href="/empresas" className="vc-focus vc-small mt-vc-4 inline-flex items-center gap-vc-2 font-bold text-vc-brand underline underline-offset-4">
              ¿Quieres regalar a un grupo? Explora regalos para empresas <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
            </Link>
          </div>
          <div aria-hidden="true" className="relative mx-auto grid w-full max-w-md gap-vc-4">
            <GiftCard fill="brand" label="Tarjeta regalo" code="854D DSF2" className="relative z-20 w-5/6" />
            <GiftCard fill="accent" whiteLabel caption="Escanea para ver tu código" className="relative z-10 ml-auto w-5/6 -mt-vc-6" />
          </div>
        </Section>

        <Section id="consultar-tarjeta" aria-label="Consultar tarjeta" tone="soft" className="scroll-mt-vc-6">
          <div className="max-w-xl"><RedemptionLookup /></div>
        </Section>

        <Section theme="dark" innerClassName="grid gap-vc-12 md:grid-cols-2">
          <article id="tarjetas" className="scroll-mt-vc-12 border-t border-vc-line pt-vc-6">
            <Gift aria-hidden="true" className="size-8 text-vc-accent" />
            <h2 className="vc-h1 mt-vc-4 text-vc-ink">Tarjetas regalo con tu marca</h2>
            <p className="vc-body mt-vc-4 max-w-md text-vc-ink-muted">Tu cliente recibe una tarjeta física con QR o un código por correo, identificado con tu tienda. Acordamos contigo las condiciones de canje.</p>
            <ButtonLink href="#solicitar-cuenta" variant="secondary" className="mt-vc-6">Quiero tarjetas con mi marca</ButtonLink>
          </article>
          <article id="entretenimiento" className="scroll-mt-vc-12 border-t border-vc-line pt-vc-6">
            <div className="flex gap-vc-2 text-vc-accent">
              <Gamepad2 aria-hidden="true" className="size-8" /><MonitorPlay aria-hidden="true" className="size-8" />
            </div>
            <h2 className="vc-h1 mt-vc-4 text-vc-ink">Tarjetas regalo de entretenimiento</h2>
            <p className="vc-body mt-vc-4 max-w-md text-vc-ink-muted">Videojuegos y streaming. Confirmamos marcas, denominaciones, región o moneda y condiciones de canje antes de preparar tu pedido.</p>
            {catalog.length > 0 && (
              <ul className="mt-vc-4 divide-y divide-vc-line border-y border-vc-line">
                {catalog.map((item) => (
                  <li key={`${item.name}-${item.regionOrCurrency ?? ""}-${item.denominations ?? ""}`} className="vc-small py-vc-2">
                    <p className="font-bold text-vc-ink">{item.name}</p>
                    {(item.regionOrCurrency || item.denominations) && <p className="text-vc-ink-muted">{[item.regionOrCurrency, item.denominations].filter(Boolean).join(" · ")}</p>}
                    <p className="text-vc-ink-muted">{item.redemption || "Consulta la región, denominaciones y condiciones de canje al cotizar."}</p>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-vc-6 flex flex-wrap gap-vc-4">
              <ButtonLink href="/tiendas/gamer" variant="action">Tiendas gamer</ButtonLink>
              <ButtonLink href="/tiendas/tecnologia" variant="secondary">Tiendas de tecnología</ButtonLink>
            </div>
          </article>
        </Section>

        <Section id="como-funciona" aria-labelledby="como-funciona-titulo">
          <h2 id="como-funciona-titulo" className="vc-h1 text-vc-ink">Una operación clara desde la primera venta.</h2>
          <p className="vc-body mt-vc-2 max-w-2xl text-vc-ink-muted">El proceso separa la apertura comercial de la operación diaria de tu equipo.</p>
          <ol className="mt-vc-6 grid gap-vc-4 md:grid-cols-4">
            {howItWorks.map(([title, copy], index) => (
              <li key={title} className="rounded-vc-lg border border-vc-line bg-vc-surface-raised p-vc-6">
                <span className="vc-label text-vc-brand">Paso {index + 1}</span>
                <h3 className="vc-h2 mt-vc-2 text-vc-ink">{title}</h3>
                <p className="vc-body mt-vc-2 text-vc-ink-muted">{copy}</p>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="control" aria-labelledby="control-titulo" className="pt-0 md:pt-0" innerClassName="grid gap-vc-12 md:grid-cols-[0.8fr_1.2fr]">
          <div>
            <h2 id="control-titulo" className="vc-h1 text-vc-ink">Control para quien opera el negocio.</h2>
            <p className="vc-body mt-vc-2 text-vc-ink-muted">La cuenta reúne las acciones comerciales y su trazabilidad sin quitarle protagonismo a tu tienda.</p>
          </div>
          <ul className="grid gap-vc-4 sm:grid-cols-2">
            {control.map(([Icon, title, copy]) => (
              <li key={title} className="rounded-vc-lg border border-vc-line bg-vc-surface-raised p-vc-6">
                <Icon aria-hidden="true" className="size-6 text-vc-brand" />
                <h3 className="vc-h2 mt-vc-4 text-vc-ink">{title}</h3>
                <p className="vc-body mt-vc-2 text-vc-ink-muted">{copy}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section tone="soft" aria-label="Por qué Vercode">
          <ul className="grid gap-vc-6 md:grid-cols-3">
            {trust.map(([Icon, title, copy]) => (
              <li key={title} className="flex gap-vc-4">
                <Icon aria-hidden="true" className="mt-1 size-5 shrink-0 text-vc-brand" />
                <div><h3 className="vc-body font-bold text-vc-ink">{title}</h3><p className="vc-small mt-vc-2 text-vc-ink-muted">{copy}</p></div>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="preguntas" aria-labelledby="preguntas-titulo" innerClassName="grid gap-vc-12 md:grid-cols-[0.8fr_1.2fr]">
          <div>
            <h2 id="preguntas-titulo" className="vc-h1 text-vc-ink">Preguntas antes de abrir una cuenta.</h2>
            <p className="vc-body mt-vc-2 text-vc-ink-muted">Respuestas concretas sobre el funcionamiento comercial y operativo.</p>
          </div>
          <Faq items={faqs} />
        </Section>

        <Section id="solicitar-cuenta" aria-labelledby="solicitar-titulo" tone="soft" className="scroll-mt-vc-6" innerClassName="grid gap-vc-12 md:grid-cols-[0.8fr_1.2fr]">
          <div className="relative">
            <span className="vc-label text-vc-brand">Cuenta comercial Vercode</span>
            <h2 id="solicitar-titulo" className="vc-h1 mt-vc-2 text-vc-ink">Una cuenta preparada para tu forma de vender.</h2>
            <p className="vc-body mt-vc-4 text-vc-ink-muted">Comparte los datos esenciales de tu comercio. Revisaremos tu operación y la modalidad comercial adecuada.</p>
            <dl className="mt-vc-6 divide-y divide-vc-line border-y border-vc-line">
              <div className="grid grid-cols-[8rem_1fr] gap-vc-4 py-vc-4">
                <dt className="vc-small font-bold text-vc-ink">Revisión</dt>
                <dd className="vc-small text-vc-ink-muted">El equipo comercial valida la información de tu negocio.</dd>
              </div>
              <div className="grid grid-cols-[8rem_1fr] gap-vc-4 py-vc-4">
                <dt className="vc-small font-bold text-vc-ink">Configuración</dt>
                <dd className="vc-small text-vc-ink-muted">Definimos catálogo, usuarios y condiciones para operar.</dd>
              </div>
            </dl>
            <QrPattern color="brand" className="mt-vc-6 hidden size-16 md:block" />
          </div>
          <div className="rounded-vc-lg border border-vc-line bg-vc-surface-raised p-vc-6">
            <h3 className="vc-h2 text-vc-ink">Datos de tu negocio</h3>
            <p className="vc-small mt-vc-2 text-vc-ink-muted">Usaremos esta información únicamente para contactarte.</p>
            <div className="mt-vc-6"><LeadForm form="store" whatsappPhone={whatsappNumber} /></div>
          </div>
        </Section>
      </main>
      <BrandFooter />
    </>
  );
}
