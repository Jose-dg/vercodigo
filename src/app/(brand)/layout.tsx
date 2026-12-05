import { JetBrains_Mono, Manrope } from "next/font/google";

/**
 * Páginas públicas con el sistema de marca (/, /empresas, /tiendas/*, /privacidad,
 * /_brand). Las fuentes de marca solo se descargan aquí: la app logueada y la
 * página de canje (/scan) no cambian. El tema claro se fija explícitamente para
 * que la preferencia de color del visitante no lo altere.
 */
const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "700", "800"],
  display: "swap",
  variable: "--font-manrope",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "600"],
  display: "swap",
  variable: "--font-jetbrains",
});

export default function BrandLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-vc-theme="light" className={`${manrope.variable} ${jetbrains.variable} min-h-screen font-vc-sans antialiased`}>
      {children}
    </div>
  );
}
