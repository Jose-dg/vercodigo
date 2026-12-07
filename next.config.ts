import type { NextConfig } from "next";

/**
 * CSP de la página de canje (/scan/<código>): el código es dinero y su URL no debe
 * llegar a terceros. Solo se permite el propio sitio y Clerk (lo carga el layout raíz;
 * orígenes según la guía de CSP de Clerk). Cualquier rastreador (Google, Meta,
 * LinkedIn) queda bloqueado por el navegador aunque alguien lo incluya por error.
 */
const dev = process.env.NODE_ENV !== "production";
const clerkOrigins = "https://*.vercode.me https://*.clerk.accounts.dev";
const scanContentSecurityPolicy = [
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""} ${clerkOrigins} https://challenges.cloudflare.com`,
  `connect-src 'self' ${clerkOrigins} https://clerk-telemetry.com${dev ? " ws: wss:" : ""}`,
  "frame-src 'self' https://challenges.cloudflare.com",
  "worker-src 'self' blob:",
  "form-action 'self'",
  "base-uri 'self'",
].join("; ");

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
        ],
      },
      {
        // Consulta de saldo de un bono (/bono#CÓDIGO): mismo resguardo que la página de canje.
        source: "/bono",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, noarchive, nosnippet" },
          { key: "Cache-Control", value: "no-store" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Content-Security-Policy", value: scanContentSecurityPolicy },
        ],
      },
      {
        source: "/scan/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, noarchive, nosnippet" },
          { key: "Cache-Control", value: "no-store" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Content-Security-Policy", value: scanContentSecurityPolicy },
        ],
      },
    ];
  },
};

export default nextConfig;
