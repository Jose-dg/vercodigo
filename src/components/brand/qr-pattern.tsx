import { cn } from "@/lib/utils";

const MODULE = 8;
const GAP = 4;
const PITCH = MODULE + GAP;

/** Módulos encendidos de una grilla 7×7 con tres "ojos" en las esquinas (fijo: sin datos reales). */
const GRID = [
  "1110111",
  "1010101",
  "1110011",
  "0001010",
  "1110101",
  "1010010",
  "1110110",
];

export type QrPatternColor = "brand" | "accent" | "brand-soft";

const colors: Record<QrPatternColor, string> = {
  brand: "text-vc-brand",
  accent: "text-vc-accent",
  "brand-soft": "text-vc-brand-soft",
};

/** Motivo decorativo de la marca. Siempre aria-hidden y nunca detrás de texto. */
export function QrPattern({ color = "brand", className }: { color?: QrPatternColor; className?: string }) {
  const size = GRID.length * PITCH - GAP;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${size} ${size}`}
      width={size}
      height={size}
      className={cn("shrink-0", colors[color], className)}
    >
      {GRID.flatMap((row, y) => [...row].map((cell, x) => cell === "1" ? (
        <rect key={`${x}-${y}`} x={x * PITCH} y={y * PITCH} width={MODULE} height={MODULE} fill="currentColor" />
      ) : null))}
    </svg>
  );
}
