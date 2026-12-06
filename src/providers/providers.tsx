"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";

import { isBrandRoute } from "@/lib/marketing/brand-routes";

// Import dinámico: el JS de Clerk, sonner y la barra de navegación queda en su propio
// chunk y solo se descarga cuando se renderiza, es decir, fuera de las páginas de marca.
const AppProviders = dynamic(() => import("./app-providers"));

/** Las páginas de marca no usan sesión ni avisos: se sirven sin AppProviders. */
export function Providers({ children }: { children: React.ReactNode }) {
    if (isBrandRoute(usePathname() ?? "")) return children;
    return <AppProviders>{children}</AppProviders>;
}
