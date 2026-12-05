import { marketingConfig } from "@/lib/marketing/config";

/** Schema.org Organization para las landings. Solo datos públicos y configurados. */
export function OrganizationJsonLd() {
  const url = marketingConfig.brand.canonicalUrl.replace(/\/$/, "");
  const data = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: marketingConfig.brand.name,
    url,
    description: marketingConfig.brand.description,
    areaServed: "CO",
    ...(marketingConfig.company.legalName ? { legalName: marketingConfig.company.legalName } : {}),
    ...(marketingConfig.contact.email ? { email: marketingConfig.contact.email } : {}),
    ...(marketingConfig.contact.linkedinUrl ? { sameAs: [marketingConfig.contact.linkedinUrl] } : {}),
  };
  return (
    <script
      type="application/ld+json"
      // JSON serializado de constantes del servidor; "<" escapado para no cerrar el script.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
