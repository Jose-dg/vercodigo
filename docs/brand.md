# Sistema de marca de Vercode

Este documento explica cómo se aplica la marca en las páginas públicas de vercode.me: la home, `/tiendas/gamer`, `/tiendas/tecnologia`, `/empresas` y `/privacidad`.

- Referencia visual: [artefacto del sistema de marca](https://claude.ai/artifact/BjC4XmsEcAkcqDnAZ62wP6).
- Revisión en el sitio: `/_brand`. Esa página no se indexa, no está en el sitemap y no mide nada.

La app logueada (panel, pedidos y activaciones) y la página de canje `/scan/<código>` **no usan este sistema todavía**. Conservan su diseño y siguen sin rastreadores.

## Esencia

Vercode es infraestructura B2B de regalos digitales: un proveedor confiable que trabaja detrás de tiendas y empresas y nunca compite por el cliente final.

- **Personalidad:** precisa, cercana, tranquila, con energía tecnológica y gamer. Sin urgencia falsa ni superlativos.
- **Color:** violeta (seriedad, tecnología) y menta esmeralda (acción, regalo).
- **Motivo gráfico:** módulos cuadrados de QR.

## Dónde vive

| Pieza | Archivo |
|---|---|
| Tokens (fuente única de verdad) | `src/styles/tokens.css`, importado al inicio de `src/app/globals.css` |
| Integración con Tailwind (prefijo `vc-`) | `tailwind.config.ts` → `colors.vc`, `fontFamily.vc-*`, `spacing.vc-*`, `borderRadius.vc-*`, `maxWidth.vc-page` |
| Fuentes (Manrope y JetBrains Mono, `next/font`) | `src/app/(brand)/layout.tsx` |
| Componentes | `src/components/brand/` |
| Páginas | `src/app/(brand)/` (la carpeta `%5Fbrand` sirve `/_brand`; Next trata `_carpeta` como privada) |
| Pruebas | `tests/brand-system.test.mjs`: sin colores sueltos y contraste de cada par. ESLint (`eslint.config.mjs`) marca los colores sueltos en el editor. CI: `.github/workflows/brand-growth.yml` corre ambos en cada PR y push a main |

## Tokens

### Color

| Token | Claro | Oscuro | Úsalo para | Nunca |
|---|---|---|---|---|
| `surface` | `#F8F7FC` | `#160F24` | Fondo de página | — |
| `surface-raised` | `#FFFFFF` | `#201736` | Tarjetas, formularios, paneles | — |
| `ink` | `#160F24` | `#F8F7FC` | Texto principal y titulares | — |
| `ink-muted` | `#5B5470` | `#B3ABC8` | Texto secundario, ayudas, metadatos; borde de campos | Texto principal |
| `brand` | `#5B21B6` | `#A78BFA` | Botón primario, enlaces, acentos | Más de un botón primario por vista |
| `on-brand` | `#FFFFFF` | `#160F24` | Texto sobre `brand` | `ink` sobre `brand` en claro |
| `brand-soft` | `#EDE7FB` | `#2E1F57` | Fondos de sección alternos, chips | Texto `on-brand` encima |
| `accent` | `#2EE59D` | `#2EE59D` | Botón de acción de pauta en secciones oscuras, tarjeta regalo, etiqueta "Nuevo" | Texto sobre fondo claro |
| `on-accent` | `#160F24` | `#160F24` | Texto sobre `accent` | — |
| `success` | `#0E7C5A` | `#2EE59D` | Texto de estados positivos (entregado, activo) | Fondos grandes |
| `line` | `#E2DDF0` | `#2C2340` | Bordes y divisores | Bordes de controles (usar `ink-muted`) |
| `danger` | `#B42318` | `#F97066` | Errores y validaciones | Decoración |

Además existe `--vc-focus`, que no es un color nuevo: apunta a `brand` en claro y a `accent` en oscuro. Lo usa el anillo de foco.

Los hex solo viven en `tokens.css`. En componentes y páginas se usan las clases `bg-vc-*`, `text-vc-*` y `border-vc-*`, o `var(--vc-*)`. La prueba `brand-system` falla si aparece un hex, `rgb()`/`hsl()` o un color de la paleta por defecto de Tailwind en `src/components/brand` o `src/app/(brand)`.

Las páginas de marca no cargan Clerk, sonner ni la barra de navegación: `src/providers/providers.tsx` las deja fuera con `isBrandRoute()` y `AppProviders` se importa de forma dinámica. Un componente de marca no debe usar `toast()` ni hooks de Clerk.

### Contraste verificado (WCAG AA)

| Par | Claro | Oscuro | Mínimo |
|---|---|---|---|
| `ink` / `surface` | 17,5 | 17,5 | 4,5 |
| `ink-muted` / `surface` | 6,7 | 8,5 | 4,5 |
| `ink-muted` / `brand-soft` | 5,9 | 6,6 | 4,5 |
| `brand` / `surface` (enlaces) | 8,4 | 6,8 | 4,5 |
| `on-brand` / `brand` | 9,0 | 6,8 | 4,5 |
| `on-accent` / `accent` | 11,4 | 11,4 | 4,5 |
| `success` / `surface-raised` | 5,2 | 10,4 | 4,5 |
| `danger` / `surface-raised` | 6,6 | 6,1 | 4,5 |
| `accent` / `surface` (foco y CTA en oscuro) | — | 11,4 | 3 |

`accent` sobre fondo claro da 1,5:1. Por eso nunca se usa como texto ni como foco en secciones claras. La prueba recalcula esta tabla desde `tokens.css`: un par nuevo debe agregarse ahí antes de usarse.

### Tipografía

Manrope (400, 500, 700 y 800) para todo el texto. JetBrains Mono (500 y 600) **solo para códigos**.

| Clase | Tamaño / interlineado | Peso | Extra | Uso |
|---|---|---|---|---|
| `.vc-display` | 48/52 (móvil 36/40) | 800 | `-0.02em` | Titular del hero |
| `.vc-h1` | 32/40 (móvil 28/34) | 700 | `-0.01em` | Títulos de sección |
| `.vc-h2` | 24/32 | 700 | — | Subtítulos, tarjetas |
| `.vc-body` | 16/24 | 400 | — | Texto general (botones con `font-bold`) |
| `.vc-small` | 14/20 | 500 | — | Ayudas, notas |
| `.vc-label` | 12/16 | 700 | mayúsculas, `0.06em` | Etiquetas, sobretítulos |
| `.vc-code` | 18/28 | 600 mono | `0.08em` | Códigos de ejemplo |

Las clases de texto se declaran antes de las utilidades de Tailwind, así que `font-bold` y similares las ajustan en el mismo elemento.

### Espaciado, radios y profundidad

- Espaciado: `vc-2` (8 px), `vc-4` (16 px), `vc-6` (24 px), `vc-12` (48 px) y múltiplos de 8. Las secciones usan `vc-12` en desktop y `vc-6` en móvil.
- Radios: `rounded-vc-sm` (4 px) para chips y códigos, `rounded-vc-md` (8 px) para botones y campos, `rounded-vc-lg` (16 px) para tarjetas y la tarjeta regalo.
- Sin sombras ni degradados. La profundidad sale de `surface-raised` más un borde `line`.
- Ancho máximo de contenido: `max-w-vc-page` (1120 px).

## Los dos modos

El tema de cada sección lo decide el diseño, no el sistema operativo del visitante. Por eso se usa el atributo `data-vc-theme`, no `prefers-color-scheme` ni el `data-theme` de next-themes que usa la app logueada.

**Sección oscura** (`<Section theme="dark">`): hero de tiendas y bloque de CTA final.
- Fondo `surface` (violeta noche) y texto `ink`.
- Botón principal en `accent` con `on-accent` (`variant="action"`).
- El foco usa `accent`.

**Sección clara** (`<Section>`, por defecto): contenido y `/empresas`.
- Fondo `surface`, texto `ink` y botón principal en `brand` con `on-brand`.
- Chips en `brand-soft` y un toque de `accent`.
- `tone="soft"` pone el fondo alterno `brand-soft`.

Proporción por página: alrededor de 60 % fondo, 30 % violeta (`brand` y `brand-soft`) y 10 % menta (`accent`).

## Componentes (`src/components/brand/`)

| Componente | Notas |
|---|---|
| `Wordmark` | "vercode" en Manrope 800. Es el único lugar del logotipo (ver abajo). |
| `Button`, `ButtonLink`, `ExternalButtonLink`, `buttonClass` | Variantes `primary`, `action` y `secondary`. Alto mínimo 44 px, radio `md`, foco visible. |
| `WhatsAppButton` | Crea el lead con `ref`, registra `whatsapp_click` y abre `wa.me` (ver `docs/growth-tracking.md`). |
| `Badge` | Variantes `neutral`, `new` y `success`. |
| `CodeChip` | Mono sobre `brand-soft`. **Solo códigos de ejemplo**, nunca reales. |
| `GiftCard` | Proporción 1,586:1, radio `lg`, relleno `brand`, `accent` o `brand-soft`. La variante `whiteLabel` reserva el espacio del logo del comercio. Es decorativa (`aria-hidden`). |
| `QrPattern` | SVG decorativo con módulos de 8 px y separación de 4 px, en color `brand`, `accent` o `brand-soft`. Va en esquinas y nunca detrás de texto. |
| `Section` | `theme`, `tone`, ancho de 1120 px y padding de marca. |
| `BrandStrip` | Marcas como chips de texto (nunca logos de terceros), con la nota "Distribuidor de códigos digitales". |
| `Faq` | Acordeón con `details`/`summary` nativos, accesible sin JS. |
| `Testimonials` | No se muestra mientras la lista esté vacía. Solo testimonios reales. |
| `LeadForm` | `form="store" \| "company" \| "resource"` (ver `docs/growth-tracking.md`). |
| `InvestmentCalculator` | Empleados × valor por regalo. Nunca muestra margen. |
| `CalEmbed` | Carga Cal.com solo al pulsar "Ver horarios disponibles", con el color de `--vc-brand`. |
| `BrandHeader` / `BrandFooter` | Logotipo y un solo CTA, sin menú. El pie lleva el aviso de marcas y el enlace a preferencias de cookies. |
| `StoreLanding` | Plantilla de `/tiendas/*`: el contenido de cada landing está en su `page.tsx`. |

## Reglas de copy

- Hablar como **distribuidor**: "Distribuidor de códigos digitales". Nunca dueño ni socio oficial de las marcas. El aviso de marcas registradas va en el pie de todas las páginas.
- "**Sin inventario: compras solo lo que vendes**". Nunca "sin inversión", porque las cuentas operan con saldo prepagado o crédito aprobado.
- No inventar testimonios, cifras de clientes ni logos. Los bloques vacíos se ocultan.
- Español de Colombia, tuteo profesional y frases cortas. Los botones empiezan con verbo y no llevan signos de exclamación.
- Fotos: solo propias. Donde faltan hay un comentario `TODO: foto real de tarjetas`; la ilustración `GiftCard` ocupa ese lugar mientras tanto.

## Reemplazar el `Wordmark` por el logo definitivo

1. Guardar el SVG optimizado en `src/components/brand/` como componente, o en `public/brand/` si es un archivo.
2. En `src/components/brand/wordmark.tsx`, reemplazar el `<span aria-hidden="true">vercode</span>` por el SVG. Mantener `role="img"` y `aria-label="Vercode"` en el contenedor, y usar `fill="currentColor"` para que herede `ink` o el color de la sección. El alto debe seguir el tamaño de fuente (`height="1em"`).
3. No hay que tocar las páginas: el encabezado, el pie, la tarjeta regalo y `/_brand` usan `<Wordmark />`.
4. Revisar `/_brand` en ambos temas y correr `npm run test:growth`.

## Agregar una página de marca

1. Crearla en `src/app/(brand)/`, con `Section`, componentes de marca y solo clases `vc-*`.
2. Si es comercial y debe medirse, agregarla a `publicMarketingPath` en `src/lib/marketing/attribution.ts` y al sitemap.
3. Agregarla a `src/lib/marketing/brand-routes.ts`, porque las páginas de marca no pasan por Clerk. Si la página necesita sesión, no va en esa lista.
4. Metadatos con `landingMetadata()` (`src/lib/marketing/seo.ts`) y `OrganizationJsonLd`.
