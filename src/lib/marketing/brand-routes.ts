/**
 * Páginas públicas de marca (landings, privacidad y /_brand). No usan sesión: el
 * proxy no corre Clerk en ellas y el cliente no monta ClerkProvider, así no hay
 * redirección de handshake ni ~370 KB de JS de Clerk en la carga de una landing.
 * Es una lista de permitidas: una página de marca nueva se agrega aquí a propósito.
 */
const BRAND_ROUTES = new Set(["/", "/empresas", "/tiendas/gamer", "/tiendas/tecnologia", "/privacidad", "/_brand"]);

export function isBrandRoute(pathname: string) {
  return BRAND_ROUTES.has(pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname);
}
