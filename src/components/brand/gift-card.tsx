import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { CodeChip } from "./code-chip";
import { QrPattern, type QrPatternColor } from "./qr-pattern";
import { Wordmark } from "./wordmark";

export type GiftCardFill = "brand" | "accent" | "brand-soft";

const fills: Record<GiftCardFill, { card: string; qr: QrPatternColor; muted: string }> = {
  brand: { card: "bg-vc-brand text-vc-on-brand", qr: "accent", muted: "text-vc-on-brand" },
  accent: { card: "bg-vc-accent text-vc-on-accent", qr: "brand", muted: "text-vc-on-accent" },
  "brand-soft": { card: "border border-vc-line bg-vc-brand-soft text-vc-ink", qr: "brand", muted: "text-vc-ink-muted" },
};

type GiftCardProps = {
  fill?: GiftCardFill;
  /** Código de ejemplo para el CodeChip; nunca uno real. */
  code?: string;
  /** Texto de la esquina inferior cuando no hay código. */
  caption?: ReactNode;
  /** Etiqueta superior (p. ej. la marca del producto). */
  label?: ReactNode;
  /** Marca blanca: reserva el espacio del logo del comercio. */
  whiteLabel?: boolean;
  showQr?: boolean;
  className?: string;
};

/**
 * Tarjeta regalo ilustrativa con proporción 1,586:1 (tarjeta ISO). Es decorativa:
 * se oculta a lectores de pantalla; el texto que la rodea explica el producto.
 */
export function GiftCard({ fill = "brand", code, caption, label, whiteLabel = false, showQr = true, className }: GiftCardProps) {
  const style = fills[fill];
  return (
    <div
      aria-hidden="true"
      className={cn("relative flex aspect-[1.586/1] w-full flex-col justify-between overflow-hidden rounded-vc-lg p-vc-6", style.card, className)}
    >
      <div className="flex items-start justify-between gap-vc-4">
        {whiteLabel ? (
          <span className={cn("vc-label rounded-vc-sm border border-dashed border-current px-vc-2 py-vc-2", style.muted)}>
            Logo de tu tienda
          </span>
        ) : (
          <span className="vc-h2"><Wordmark /></span>
        )}
        {showQr && <QrPattern color={style.qr} className="size-14" />}
      </div>
      <div className="flex flex-wrap items-end justify-between gap-vc-2">
        {label && <span className="vc-label">{label}</span>}
        {code ? <CodeChip code={code} /> : caption ? <span className="vc-small">{caption}</span> : null}
      </div>
    </div>
  );
}
