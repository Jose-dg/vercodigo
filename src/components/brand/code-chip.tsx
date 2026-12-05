import { cn } from "@/lib/utils";

/** Código de EJEMPLO en mono. Nunca se usa con códigos reales (los códigos son dinero). */
export function CodeChip({ code, className }: { code: string; className?: string }) {
  return (
    <span className={cn("vc-code inline-flex rounded-vc-sm bg-vc-brand-soft px-vc-2 text-vc-ink", className)}>
      {code}
    </span>
  );
}
