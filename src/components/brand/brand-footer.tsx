import Link from "next/link";

import { MarketingAnalytics } from "@/components/marketing/marketing-analytics";
import { hasConfiguredLegalIdentity, marketingConfig } from "@/lib/marketing/config";
import { PRIVACY_POLICY_PATH } from "@/lib/marketing/privacy";
import { Wordmark } from "./wordmark";

const linkClass = "vc-focus vc-small text-vc-ink-muted underline-offset-4 hover:text-vc-ink hover:underline";

/**
 * Pie de las páginas públicas. Monta MarketingAnalytics (banner de cookies y etiquetas
 * con consentimiento): solo lo usan páginas comerciales de la lista permitida.
 */
export function BrandFooter({ analytics = true }: { analytics?: boolean }) {
  const { legalName, taxId, address } = marketingConfig.company;
  return (
    <footer data-vc-theme="light" className="border-t border-vc-line px-vc-4 py-vc-12 md:px-vc-6">
      <div className="mx-auto grid w-full max-w-vc-page gap-vc-6 md:grid-cols-[1fr_auto] md:items-start">
        <div>
          <Link href="/" className="vc-focus vc-h2 text-vc-ink"><Wordmark /></Link>
          <p className="vc-small mt-vc-2 max-w-md text-vc-ink-muted">
            Distribuidor de códigos digitales y tarjetas regalo para tiendas y empresas en Colombia.
          </p>
          {hasConfiguredLegalIdentity && (
            <p className="vc-small mt-vc-4 text-vc-ink-muted">{legalName} · NIT {taxId}<br />{address}</p>
          )}
        </div>
        <nav aria-label="Enlaces del sitio" className="flex flex-wrap gap-x-vc-6 gap-y-vc-2">
          <Link href="/tiendas/gamer" className={linkClass}>Tiendas gamer</Link>
          <Link href="/tiendas/tecnologia" className={linkClass}>Tiendas de tecnología</Link>
          <Link href="/empresas" className={linkClass}>Regalos para empresas</Link>
          <Link href="/#consultar-tarjeta" className={linkClass}>Consultar mi código</Link>
          <Link href={marketingConfig.urls.login} className={linkClass}>Iniciar sesión</Link>
          <Link href={PRIVACY_POLICY_PATH} className={linkClass}>Política de datos</Link>
          {marketingConfig.contact.linkedinUrl && <a href={marketingConfig.contact.linkedinUrl} rel="noreferrer" target="_blank" className={linkClass}>LinkedIn</a>}
          {analytics && <span className={linkClass}><MarketingAnalytics /></span>}
        </nav>
      </div>
      <p className="vc-small mx-auto mt-vc-6 w-full max-w-vc-page border-t border-vc-line pt-vc-6 text-vc-ink-muted">
        Las marcas mencionadas pertenecen a sus respectivos titulares. Vercode es distribuidor de sus códigos digitales y no afirma afiliación ni patrocinio salvo autorización expresa.
      </p>
    </footer>
  );
}
