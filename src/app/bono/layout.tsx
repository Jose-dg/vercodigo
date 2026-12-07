import type { Metadata } from "next";

/**
 * El cliente final llega aquí desde el QR de su bono (`/bono#CÓDIGO`). Como /scan:
 * fuera de buscadores, sin medición ni píxeles (CSP en next.config.ts) y el código
 * en el fragmento, que el navegador no envía al servidor.
 */
export const metadata: Metadata = {
    title: { absolute: "Saldo de tu bono" },
    description: null,
    robots: { index: false, follow: false, nocache: true },
    icons: { icon: "/redeem-icon.svg" },
    manifest: null,
    appleWebApp: null,
    openGraph: null,
    twitter: null,
};

export default function BonoLayout({ children }: { children: React.ReactNode }) {
    return children;
}
