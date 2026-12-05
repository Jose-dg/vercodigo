import type { Metadata } from "next";

import { Badge } from "@/components/brand/badge";
import { BrandHeader } from "@/components/brand/brand-header";
import { BrandStrip } from "@/components/brand/brand-strip";
import { Button } from "@/components/brand/button";
import { CodeChip } from "@/components/brand/code-chip";
import { Faq } from "@/components/brand/faq";
import { SelectField, TextField } from "@/components/brand/field";
import { GiftCard } from "@/components/brand/gift-card";
import { InvestmentCalculator } from "@/components/brand/investment-calculator";
import { QrPattern } from "@/components/brand/qr-pattern";
import { Section } from "@/components/brand/section";
import { WhatsAppButton } from "@/components/brand/whatsapp-button";
import { Wordmark } from "@/components/brand/wordmark";

/*
 * /_brand: referencia visual del sistema de marca para revisión. La carpeta es
 * %5Fbrand porque Next trata "_carpeta" como privada. noindex, fuera del sitemap y
 * sin MarketingAnalytics (no carga banner ni etiquetas). Los botones no llaman APIs.
 */
export const metadata: Metadata = {
  title: "Sistema de marca | Vercode",
  robots: { index: false, follow: false },
};

const colors = [
  ["surface", "Fondo de página"],
  ["surface-raised", "Tarjetas, formularios, paneles"],
  ["ink", "Texto principal y titulares"],
  ["ink-muted", "Texto secundario, ayudas"],
  ["brand", "Botón primario, enlaces, acentos"],
  ["on-brand", "Texto sobre brand"],
  ["brand-soft", "Fondos alternos, chips"],
  ["accent", "CTA de pauta en oscuro, regalo, Nuevo"],
  ["on-accent", "Texto sobre accent"],
  ["success", "Estados positivos"],
  ["line", "Bordes y divisores"],
  ["danger", "Errores y validaciones"],
] as const;

const type = [
  ["vc-display", "display · 48/52 (36/40) · 800"],
  ["vc-h1", "h1 · 32/40 (28/34) · 700"],
  ["vc-h2", "h2 · 24/32 · 700"],
  ["vc-body", "body · 16/24 · 400"],
  ["vc-small", "small · 14/20 · 500"],
  ["vc-label", "label · 12/16 · 700"],
] as const;

function Showcase({ theme }: { theme: "light" | "dark" }) {
  return (
    <Section theme={theme} aria-labelledby={`tema-${theme}`}>
      <h2 id={`tema-${theme}`} className="vc-h1 text-vc-ink">Tema {theme === "light" ? "claro" : "oscuro"}</h2>

      <h3 className="vc-h2 mt-vc-12 text-vc-ink">Color</h3>
      <ul className="mt-vc-4 grid gap-vc-4 sm:grid-cols-2 md:grid-cols-4">
        {colors.map(([token, use]) => (
          <li key={token} className="rounded-vc-md border border-vc-line bg-vc-surface-raised p-vc-2">
            <div aria-hidden="true" className="h-16 rounded-vc-sm border border-vc-line" style={{ background: `var(--vc-${token})` }} />
            <p className="vc-small mt-vc-2 font-vc-mono font-bold text-vc-ink">--vc-{token}</p>
            <p className="vc-small text-vc-ink-muted">{use}</p>
          </li>
        ))}
      </ul>

      <h3 className="vc-h2 mt-vc-12 text-vc-ink">Tipografía</h3>
      <div className="mt-vc-4 space-y-vc-4">
        {type.map(([className, spec]) => (
          <div key={className} className="border-b border-vc-line pb-vc-4">
            <p className={`${className} text-vc-ink`}>Regalos digitales para tu tienda</p>
            <p className="vc-small mt-vc-2 text-vc-ink-muted">.{className} · {spec}</p>
          </div>
        ))}
        <div className="border-b border-vc-line pb-vc-4">
          <CodeChip code="854D DSF2" />
          <p className="vc-small mt-vc-2 text-vc-ink-muted">.vc-code · 18/28 · 600 mono · solo códigos de ejemplo</p>
        </div>
      </div>

      <h3 className="vc-h2 mt-vc-12 text-vc-ink">Logotipo</h3>
      <p className="vc-display mt-vc-4 text-vc-ink"><Wordmark /></p>

      <h3 className="vc-h2 mt-vc-12 text-vc-ink">Botones</h3>
      <div className="mt-vc-4 flex flex-wrap items-center gap-vc-4">
        <Button variant="primary">Solicitar cuenta</Button>
        <Button variant="action">Agendar reunión</Button>
        <Button variant="secondary">Calcular inversión</Button>
        <Button variant="primary" disabled>Enviando…</Button>
        <WhatsAppButton phone="" audience="stores" placement="brand_preview" fallbackHref="#" />
      </div>

      <h3 className="vc-h2 mt-vc-12 text-vc-ink">Etiquetas</h3>
      <div className="mt-vc-4 flex flex-wrap gap-vc-2">
        <Badge variant="neutral">Bienestar 2027</Badge>
        <Badge variant="new">PlayStation región USA</Badge>
        <Badge variant="success">Entregado</Badge>
      </div>

      <h3 className="vc-h2 mt-vc-12 text-vc-ink">Tarjeta regalo y patrón QR</h3>
      <div className="mt-vc-4 grid gap-vc-6 md:grid-cols-3">
        <GiftCard fill="brand" label="PlayStation USA" code="854D DSF2" />
        <GiftCard fill="accent" whiteLabel caption="Escanea para ver tu código" />
        <GiftCard fill="brand-soft" label="Streaming" caption="Entregado por email" />
      </div>
      <div className="mt-vc-6 flex gap-vc-6">
        <QrPattern color="brand" />
        <QrPattern color="accent" />
        <QrPattern color="brand-soft" />
      </div>

      <h3 className="vc-h2 mt-vc-12 text-vc-ink">Marcas del catálogo</h3>
      <BrandStrip brands={["PlayStation USA", "Xbox", "Free Fire", "Roblox", "Minecraft", "Razer Gold", "Google Play"]} className="mt-vc-4" />

      <h3 className="vc-h2 mt-vc-12 text-vc-ink">Campos</h3>
      <div className="mt-vc-4 grid max-w-2xl gap-vc-4 sm:grid-cols-2">
        <TextField id={`${theme}-name`} label="Nombre" placeholder="Ana Gómez" />
        <TextField id={`${theme}-city`} label="Ciudad" error="Escribe tu ciudad." />
        <SelectField id={`${theme}-range`} label="Número de empleados" options={["Menos de 500", "500–999"]} />
      </div>

      <h3 className="vc-h2 mt-vc-12 text-vc-ink">Calculadora</h3>
      <div className="mt-vc-4 max-w-2xl"><InvestmentCalculator /></div>

      <h3 className="vc-h2 mt-vc-12 text-vc-ink">Preguntas frecuentes</h3>
      <Faq className="mt-vc-4 max-w-2xl" items={[["¿Necesito comprar inventario?", "No. Sin inventario: compras solo lo que vendes."]]} />
    </Section>
  );
}

export default function BrandPage() {
  return (
    <>
      <BrandHeader />
      <main>
        <Section>
          <h1 className="vc-display text-vc-ink">Sistema de marca</h1>
          <p className="vc-body mt-vc-4 max-w-2xl text-vc-ink-muted">
            Tokens y componentes de las páginas públicas de Vercode. Espaciado: 8, 16, 24 y 48 px. Radios: 4, 8 y 16 px. Sin sombras ni degradados. Reglas de uso en docs/brand.md.
          </p>
        </Section>
        <Showcase theme="light" />
        <Showcase theme="dark" />
      </main>
    </>
  );
}
