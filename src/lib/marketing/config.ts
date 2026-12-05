export type MarketingCatalogItem = {
  name: string;
  status: "available" | "coming_soon";
  regionOrCurrency?: string;
  denominations?: string;
  redemption?: string;
};

function parseCatalog(value?: string): MarketingCatalogItem[] {
  if (!value) return [];

  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      // Keep existing Name:status entries. Optional pipe fields describe a confirmed offer.
      const [offer, regionOrCurrency, denominations, redemption] = entry.split("|").map((part) => part.trim());
      const [name, rawStatus] = offer.split(":").map((part) => part.trim());
      return {
        name,
        status: rawStatus === "coming_soon" ? "coming_soon" : "available",
        regionOrCurrency,
        denominations,
        redemption,
      };
    });
}

/** Número de ventas para wa.me (solo dígitos). Vacío: los botones de WhatsApp llevan al formulario. */
export const whatsappNumber = process.env.NEXT_PUBLIC_VERCODE_WHATSAPP?.replace(/\D/g, "") ?? "";

export const marketingConfig = {
  brand: {
    name: "Vercode",
    canonicalUrl:
      process.env.NEXT_PUBLIC_MARKETING_URL ?? "https://vercode.me",
    description:
      "Distribuidor de códigos digitales y tarjetas regalo con tu marca para tiendas y empresas en Colombia.",
  },
  market: {
    countryCode: "CO",
    locale: "es-CO",
    currency: "COP",
  },
  contact: {
    email: process.env.NEXT_PUBLIC_VERCODE_CONTACT_EMAIL ?? "",
    linkedinUrl: process.env.NEXT_PUBLIC_VERCODE_LINKEDIN ?? "",
  },
  company: {
    legalName: process.env.NEXT_PUBLIC_VERCODE_LEGAL_NAME ?? "",
    taxId: process.env.NEXT_PUBLIC_VERCODE_TAX_ID ?? "",
    address: process.env.NEXT_PUBLIC_VERCODE_ADDRESS ?? "",
  },
  urls: {
    login: "/login",
    redemptionBasePath: "/scan",
  },
  catalog: parseCatalog(process.env.NEXT_PUBLIC_VERCODE_CATALOG),
} as const;

export const hasConfiguredLegalIdentity = Boolean(
  marketingConfig.company.legalName &&
    marketingConfig.company.taxId &&
    marketingConfig.company.address,
);
