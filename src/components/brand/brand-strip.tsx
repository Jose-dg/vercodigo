import { cn } from "@/lib/utils";

/**
 * Marcas del catálogo como chips de texto (nunca logos de terceros), con la nota de
 * distribuidor: Vercode no es dueño ni socio oficial de las marcas.
 */
export function BrandStrip({ brands, className }: { brands: readonly string[]; className?: string }) {
  return (
    <div className={className}>
      <ul className="flex flex-wrap gap-vc-2" aria-label="Marcas del catálogo">
        {brands.map((brand) => (
          <li key={brand} className="vc-body rounded-vc-sm border border-vc-line bg-vc-surface-raised px-vc-4 py-vc-2 font-bold text-vc-ink">
            {brand}
          </li>
        ))}
      </ul>
      <p className={cn("vc-small mt-vc-4 text-vc-ink-muted")}>
        Distribuidor de códigos digitales. Las marcas pertenecen a sus respectivos titulares.
      </p>
    </div>
  );
}
