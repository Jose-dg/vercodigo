import { cn } from "@/lib/utils";

/**
 * Logotipo provisional: "vercode" en Manrope 800. Cuando llegue el logo definitivo,
 * se reemplaza el contenido por el SVG aquí mismo (mismo nombre accesible) y las
 * páginas no cambian.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("font-vc-sans font-extrabold tracking-[-0.02em]", className)} role="img" aria-label="Vercode">
      <span aria-hidden="true">vercode</span>
    </span>
  );
}
