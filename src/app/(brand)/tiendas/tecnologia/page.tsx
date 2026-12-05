import type { Metadata } from "next";

import { StoreLanding, type StoreLandingContent } from "@/components/brand/store-landing";
import { landingMetadata } from "@/lib/marketing/seo";

// Estática; la verificación de dominio de Meta (BD) se relee cada hora.
export const revalidate = 3600;

export function generateMetadata(): Promise<Metadata> {
  return landingMetadata({
    path: "/tiendas/tecnologia",
    title: "Office y antivirus para tu tienda de tecnología | Vercode",
    description: "Distribuidor de códigos digitales para tiendas de tecnología en Colombia: Office, Kaspersky, McAfee, streaming y Google Play. Sin inventario: compras solo lo que vendes.",
  });
}

const content: StoreLandingContent = {
  storeType: "tecnologia",
  badge: "Office y antivirus",
  title: "Vende Office y antivirus con cada computador, sin inventario",
  subtitle: "Licencias digitales en una sola cuenta. El código llega en segundos.",
  heroCard: { label: "Licencia digital", code: "7KQ2 M9XT" },
  problem: {
    title: "Tu cliente se lleva el computador y compra la licencia en otro lado",
    points: [
      "Tener licencias en inventario inmoviliza tu caja.",
      "Office, antivirus y tarjetas de streaming están en proveedores distintos.",
      "Si el código no llega a tiempo, el cliente se va sin la licencia.",
    ],
    answer: "Con Vercode ofreces la licencia en el momento de la venta y pides el código cuando la vendes.",
  },
  steps: [
    ["Pides en la app", "Eliges la licencia y la cantidad desde tu cuenta, con tu saldo o el crédito aprobado."],
    ["El código llega al instante", "La entrega es automática cuando el producto está disponible. Si algo requiere revisión, el equipo te acompaña."],
    ["Lo entregas con el equipo", "Entrega el código junto con el computador o véndele una tarjeta física con QR y la marca de tu tienda."],
  ],
  catalog: {
    title: "Catálogo para tiendas de tecnología",
    copy: "Licencias de productividad y seguridad, más streaming y Google Play como complemento. Confirmamos región y condiciones de activación antes de cada pedido.",
    brands: ["Microsoft Office", "Kaspersky", "McAfee", "Streaming", "Google Play"],
  },
  faqs: [
    ["¿Necesito comprar inventario?", "No. Sin inventario: compras solo lo que vendes. Tu cuenta opera con saldo prepagado o con crédito previamente aprobado, y pides cada licencia cuando la necesitas."],
    ["¿Las licencias sirven en Colombia?", "Antes de cada pedido confirmamos la región y las condiciones de activación de la licencia, para que coincidan con el equipo y la cuenta de tu cliente."],
    ["¿Cómo recibo los códigos?", "En tu cuenta de Vercode. La entrega es automática cuando el producto está disponible; si una solicitud requiere revisión o no hay disponibilidad, el equipo te avisa."],
    ["¿Vercode le vende a mis clientes?", "No. Vercode trabaja solo con tiendas y empresas y no compite por tu cliente final."],
    ["¿Cómo abro mi cuenta?", "Escríbenos por WhatsApp o déjanos tus datos. El equipo comercial revisa la información de tu tienda y te ayuda a hacer tu primer pedido."],
  ],
  testimonials: [],
  closing: "Ofrece Office y antivirus con cada computador que vendes",
};

export default function TechStoresPage() {
  return <StoreLanding content={content} />;
}
