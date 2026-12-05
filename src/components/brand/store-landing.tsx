import { whatsappNumber } from "@/lib/marketing/config";
import type { StoreType } from "@/lib/marketing/lead-options";
import { Badge } from "./badge";
import { BrandFooter } from "./brand-footer";
import { BrandHeader } from "./brand-header";
import { BrandStrip } from "./brand-strip";
import { ButtonLink } from "./button";
import { Faq } from "./faq";
import { GiftCard } from "./gift-card";
import { OrganizationJsonLd } from "./json-ld";
import { LeadForm } from "./lead-form";
import { Section } from "./section";
import { Testimonials, type Testimonial } from "./testimonials";
import { WhatsAppButton } from "./whatsapp-button";

export type StoreLandingContent = {
  storeType: StoreType;
  badge: string;
  title: string;
  subtitle: string;
  heroCard: { label: string; code: string };
  problem: { title: string; points: readonly string[]; answer: string };
  steps: readonly (readonly [title: string, copy: string])[];
  catalog: { title: string; copy: string; brands: readonly string[] };
  faqs: readonly (readonly [question: string, answer: string])[];
  testimonials: readonly Testimonial[];
  closing: string;
};

const FORM_ID = "solicitar-cuenta";

/** Landing de pauta para tiendas (gamer y tecnología): misma estructura, distinto contenido. */
export function StoreLanding({ content }: { content: StoreLandingContent }) {
  const whatsapp = (placement: string, variant: "action" | "secondary" = "action") => (
    <WhatsAppButton
      phone={whatsappNumber} audience="stores" storeType={content.storeType}
      placement={`${content.storeType}_${placement}`} variant={variant} fallbackHref={`#${FORM_ID}`}
    />
  );

  return (
    <>
      <OrganizationJsonLd />
      <BrandHeader theme="dark" cta={whatsapp("header")} />
      <main>
        <Section theme="dark" innerClassName="grid items-center gap-vc-12 md:grid-cols-[1.1fr_0.9fr]">
          <div>
            <Badge variant="new">{content.badge}</Badge>
            <h1 className="vc-display mt-vc-4 max-w-2xl text-balance text-vc-ink">{content.title}</h1>
            <p className="vc-body mt-vc-4 max-w-xl text-vc-ink-muted">{content.subtitle}</p>
            <p className="vc-body mt-vc-2 max-w-xl font-bold text-vc-ink">Sin inventario: compras solo lo que vendes.</p>
            <div className="mt-vc-6 flex flex-col gap-vc-4 sm:flex-row sm:items-center">
              {whatsapp("hero")}
              <ButtonLink href={`#${FORM_ID}`} variant="secondary">Prefiero que me contacten</ButtonLink>
            </div>
          </div>
          <div className="mx-auto w-full max-w-md">
            <GiftCard fill="brand" label={content.heroCard.label} code={content.heroCard.code} />
          </div>
        </Section>

        <Section aria-labelledby="problema">
          <div className="grid gap-vc-6 md:grid-cols-2">
            <h2 id="problema" className="vc-h1 text-vc-ink">{content.problem.title}</h2>
            <div>
              <ul className="vc-body list-disc space-y-vc-2 pl-vc-6 text-vc-ink-muted">
                {content.problem.points.map((point) => <li key={point}>{point}</li>)}
              </ul>
              <p className="vc-body mt-vc-4 font-bold text-vc-ink">{content.problem.answer}</p>
            </div>
          </div>
        </Section>

        <Section aria-labelledby="como-funciona" className="pt-0 md:pt-0">
          <h2 id="como-funciona" className="vc-h1 text-vc-ink">Cómo funciona</h2>
          <ol className="mt-vc-6 grid gap-vc-4 md:grid-cols-3">
            {content.steps.map(([title, copy], index) => (
              <li key={title} className="rounded-vc-lg border border-vc-line bg-vc-surface-raised p-vc-6">
                <span className="vc-label text-vc-brand">Paso {index + 1}</span>
                <h3 className="vc-h2 mt-vc-2 text-vc-ink">{title}</h3>
                <p className="vc-body mt-vc-2 text-vc-ink-muted">{copy}</p>
              </li>
            ))}
          </ol>
        </Section>

        <Section tone="soft" aria-labelledby="catalogo">
          <h2 id="catalogo" className="vc-h1 text-vc-ink">{content.catalog.title}</h2>
          <p className="vc-body mt-vc-2 max-w-2xl text-vc-ink-muted">{content.catalog.copy}</p>
          <BrandStrip brands={content.catalog.brands} className="mt-vc-6" />
        </Section>

        <Section aria-labelledby="tarjeta-qr" innerClassName="grid items-center gap-vc-12 md:grid-cols-2">
          <div className="mx-auto w-full max-w-md">
            {/* TODO: foto real de tarjetas impresas (next/image con alt descriptivo) cuando haya fotos propias. */}
            <GiftCard fill="accent" whiteLabel caption="Escanea para ver tu código" />
          </div>
          <div>
            <span className="vc-label text-vc-brand">Tarjeta física con QR</span>
            <h2 id="tarjeta-qr" className="vc-h1 mt-vc-2 text-vc-ink">Tu marca al frente, el canje en vercode.me</h2>
            <p className="vc-body mt-vc-4 text-vc-ink-muted">
              Ofrece tarjetas físicas con QR y el nombre de tu tienda. La activas al momento de vender y tu cliente consulta su código escaneando el QR. Mientras no esté activa, el código no se muestra.
            </p>
          </div>
        </Section>

        {content.testimonials.length > 0 && (
          <Section aria-labelledby="testimonios" className="pt-0 md:pt-0">
            <h2 id="testimonios" className="vc-h1 text-vc-ink">Lo que dicen las tiendas</h2>
            <div className="mt-vc-6"><Testimonials items={content.testimonials} /></div>
          </Section>
        )}

        <Section aria-labelledby="preguntas" innerClassName="grid gap-vc-6 md:grid-cols-[0.8fr_1.2fr]">
          <h2 id="preguntas" className="vc-h1 text-vc-ink">Preguntas frecuentes</h2>
          <Faq items={content.faqs} />
        </Section>

        <Section id={FORM_ID} aria-labelledby="formulario" tone="soft" className="scroll-mt-vc-6" innerClassName="grid gap-vc-12 md:grid-cols-[0.8fr_1.2fr]">
          <div>
            <h2 id="formulario" className="vc-h1 text-vc-ink">Te contactamos</h2>
            <p className="vc-body mt-vc-4 text-vc-ink-muted">Déjanos 4 datos y el equipo comercial te escribe por WhatsApp para abrir tu cuenta.</p>
          </div>
          <div className="rounded-vc-lg border border-vc-line bg-vc-surface-raised p-vc-6">
            <LeadForm form="store" storeType={content.storeType} whatsappPhone={whatsappNumber} />
          </div>
        </Section>

        <Section theme="dark" aria-labelledby="cta-final" innerClassName="flex flex-col items-start gap-vc-6 md:flex-row md:items-center md:justify-between">
          <h2 id="cta-final" className="vc-h1 max-w-xl text-vc-ink">{content.closing}</h2>
          {whatsapp("closing")}
        </Section>
      </main>
      <BrandFooter />
    </>
  );
}
