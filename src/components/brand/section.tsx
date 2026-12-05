import type { HTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/utils";

type SectionProps = HTMLAttributes<HTMLElement> & {
  /** dark: fondo violeta noche, texto claro y CTA en accent. */
  theme?: "light" | "dark";
  /** soft: fondo alterno brand-soft (solo en tema claro). */
  tone?: "plain" | "soft";
  children: ReactNode;
  innerClassName?: string;
};

/** Contenedor de sección: ancho máximo 1120 px; padding space-12 en desktop y space-6 en móvil. */
export function Section({ theme = "light", tone = "plain", className, innerClassName, children, ...props }: SectionProps) {
  return (
    <section
      data-vc-theme={theme}
      className={cn("px-vc-4 py-vc-6 md:px-vc-6 md:py-vc-12", tone === "soft" && theme === "light" && "bg-vc-brand-soft", className)}
      {...props}
    >
      <div className={cn("mx-auto w-full max-w-vc-page", innerClassName)}>{children}</div>
    </section>
  );
}
