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

const whatsappNumber = process.env.NEXT_PUBLIC_VERCODE_WHATSAPP?.replace(/\D/g, "") ?? "";
const whatsappMessage = encodeURIComponent(
  "Hola, quiero conocer cómo abrir una cuenta para mi empresa.",
);

export const marketingConfig = {
  brand: {
    name: "Vercode",
    canonicalUrl:
      process.env.NEXT_PUBLIC_MARKETING_URL ?? "https://vercode.me",
    description:
      "Tarjetas regalo con tu marca, códigos de entretenimiento y Rewards para empresas en Colombia.",
  },
  market: {
    countryCode: "CO",
    locale: "es-CO",
    currency: "COP",
  },
  contact: {
    email: process.env.NEXT_PUBLIC_VERCODE_CONTACT_EMAIL ?? "",
    supportHours: process.env.NEXT_PUBLIC_VERCODE_SUPPORT_HOURS ?? "",
    whatsappUrl: whatsappNumber
      ? `https://wa.me/${whatsappNumber}?text=${whatsappMessage}`
      : "#solicitar-cuenta",
    linkedinUrl: process.env.NEXT_PUBLIC_VERCODE_LINKEDIN ?? "",
    schedulingUrl: process.env.NEXT_PUBLIC_VERCODE_SCHEDULING_URL ?? "",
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
