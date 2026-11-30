import Link from "next/link";
import { LogIn } from "lucide-react";

import { marketingConfig } from "@/lib/marketing/config";
import { OfferLink } from "./offer-link";

export function MarketingHeader({ companies = false }: { companies?: boolean }) {
  return (
    <header className="marketing-header sticky top-0 z-50 border-b border-[#dce5e2] bg-[#f2f5f2]/95">
      <div className="marketing-container flex min-h-[68px] items-center justify-between gap-6">
        <Link
          href="/"
          className="text-xl font-bold tracking-[-0.05em] text-[#12333a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2457d6]"
        >
          Vercode
        </Link>

        <nav aria-label="Navegación principal" className="hidden items-center gap-7 lg:flex">
          <Link className="marketing-nav-link" href="/#tarjetas">Tarjetas regalo</Link>
          <Link className="marketing-nav-link" href="/#entretenimiento">Entretenimiento</Link>
          <OfferLink className="marketing-nav-link" href="/empresas" offer="rewards" aria-current={companies ? "page" : undefined}>Rewards para empresas</OfferLink>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href={marketingConfig.urls.login}
            className="hidden h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-[#12333a] hover:bg-white sm:inline-flex"
          >
            <LogIn aria-hidden="true" className="size-4" />
            Iniciar sesión
          </Link>
          <OfferLink
            href={companies ? "#solicitud-empresas" : "/#solicitar-cuenta"}
            offer={companies ? "rewards_quote" : "store_account"}
            className="inline-flex h-10 items-center rounded-lg bg-[#2457d6] px-4 text-sm font-semibold text-white hover:bg-[#1d46ad] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2457d6]"
          >
            {companies ? "Solicitar cotización" : "Solicitar cuenta"}
          </OfferLink>
        </div>
      </div>
      <nav aria-label="Ofertas de Vercode" className="marketing-container flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#dce5e2] py-2 lg:hidden">
        <Link className="marketing-nav-link" href="/#tarjetas">Tarjetas regalo</Link>
        <Link className="marketing-nav-link" href="/#entretenimiento">Entretenimiento</Link>
        <OfferLink className="marketing-nav-link" href="/empresas" offer="rewards" aria-current={companies ? "page" : undefined}>Rewards para empresas</OfferLink>
      </nav>
    </header>
  );
}
