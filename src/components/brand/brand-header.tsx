import Link from "next/link";
import type { ReactNode } from "react";

import { Wordmark } from "./wordmark";

/** Encabezado de las landings: logotipo y un solo CTA, sin menú que distraiga. */
export function BrandHeader({ cta, theme = "light" }: { cta?: ReactNode; theme?: "light" | "dark" }) {
  return (
    <header data-vc-theme={theme} className="border-b border-vc-line px-vc-4 md:px-vc-6">
      <div className="mx-auto flex min-h-16 w-full max-w-vc-page items-center justify-between gap-vc-4">
        <Link href="/" className="vc-focus vc-h2 text-vc-ink"><Wordmark /></Link>
        {cta}
      </div>
    </header>
  );
}
