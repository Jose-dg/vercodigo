import type { Metadata } from "next";

import { StoreLanding, type StoreLandingContent } from "@/components/brand/store-landing";
import { landingMetadata } from "@/lib/marketing/seo";

// Estática; la verificación de dominio de Meta (BD) se relee cada hora.
export const revalidate = 3600;

export function generateMetadata(): Promise<Metadata> {
  return landingMetadata({
    path: "/tiendas/gamer",
    title: "PlayStation USA y códigos gamer para tu tienda | Vercode",
    description: "Distribuidor de códigos digitales para tiendas gamer en Colombia: PlayStation región USA, Xbox, Free Fire, Roblox y más. Sin inventario: compras solo lo que vendes.",
  });
}

const content: StoreLandingContent = {
  storeType: "gamer",
  badge: "PlayStation región USA",
  title: "PlayStation USA en tu tienda, sin inventario",
  subtitle: "+25 marcas en una sola cuenta. El código llega en segundos.",
  heroCard: { label: "PlayStation USA", code: "854D DSF2" },
  problem: {
    title: "Tus clientes piden códigos que tu proveedor no tiene",
    points: [
      "No consigues PlayStation región USA cuando el cliente la pide.",
      "El catálogo se queda corto: Xbox, Free Fire, Roblox y Minecraft están en proveedores distintos.",
      "Los códigos no llegan por correo ni al instante, y la venta se enfría.",
    ],
    answer: "Con Vercode tienes el catálogo gamer en una sola cuenta y el código llega en segundos.",
  },
  steps: [
    ["Pides en la app", "Eliges el producto y la cantidad desde tu cuenta, con tu saldo o el crédito aprobado."],
    ["El código llega al instante", "La entrega es automática cuando el producto está disponible. Si algo requiere revisión, el equipo te acompaña."],
    ["Vendes código o tarjeta QR", "Entrega el código a tu cliente o véndele una tarjeta física con QR y la marca de tu tienda."],
  ],
  catalog: {
    title: "Catálogo gamer",
    copy: "Confirmamos región, denominaciones y condiciones de canje antes de cada pedido.",
    brands: ["PlayStation USA", "Xbox", "Free Fire", "Roblox", "Minecraft", "Razer Gold", "Google Play"],
  },
  faqs: [
    ["¿Necesito comprar inventario?", "No. Sin inventario: compras solo lo que vendes. Tu cuenta opera con saldo prepagado o con crédito previamente aprobado, y pides cada código cuando lo necesitas."],
    ["¿Por qué importa la región de PlayStation?", "Los códigos de PlayStation funcionan solo en cuentas de su misma región. Un código de región USA se canjea en una cuenta de PlayStation creada en Estados Unidos."],
    ["¿Cómo recibo los códigos?", "En tu cuenta de Vercode. La entrega es automática cuando el producto está disponible; si una solicitud requiere revisión o no hay disponibilidad, el equipo te avisa."],
    ["¿Vercode le vende a mis clientes?", "No. Vercode trabaja solo con tiendas y empresas y no compite por tu cliente final."],
    ["¿Cómo abro mi cuenta?", "Escríbenos por WhatsApp o déjanos tus datos. El equipo comercial revisa la información de tu tienda y te ayuda a hacer tu primer pedido."],
  ],
  testimonials: [],
  closing: "Agrega PlayStation USA y el catálogo gamer a tu tienda",
};

export default function GamerStoresPage() {
  return <StoreLanding content={content} />;
}
