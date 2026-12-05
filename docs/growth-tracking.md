# Growth: medición y atribución (Fase 1)

Esta guía explica cómo vercode.me mide visitas, solicitudes y conversiones para la pauta en Meta y LinkedIn, que empieza el 5 de enero de 2027. Indica qué hay que configurar fuera del código y cómo probar cada evento.

Lo que la Fase 1 no incluye:

- landings `/tiendas/*` (Fase 2);
- etapas del CRM (Fase 3);
- referidos (Fase 4);
- tablero `/admin/growth` (Fase 5).

## Principios

1. **La revelación de códigos nunca se mide.**
   - La medición solo corre en una lista de rutas *permitidas* (`publicMarketingPath` en `src/lib/marketing/attribution.ts`). Hoy son `/` y `/empresas`. Una ruta nueva queda fuera hasta que alguien la agregue a propósito.
   - `/scan/<código>` además responde con una `Content-Security-Policy` que solo admite el propio sitio y Clerk. El navegador bloquea Google, Meta y LinkedIn aunque alguien los incluya por error.
   - Lo verifica `tests/tracking-privacy.test.mjs`.
2. **Consentimiento (Cookiebot, elección explícita).**
   - *Estadística*: GA4, informe propio de visitas y las cookies `vc_attr` y `vc_vid`.
   - *Marketing*: píxel de Meta, LinkedIn Insight, cookies `_fbp` y `_fbc`, y envío por Conversions API.
   - Sin consentimiento, la solicitud se guarda con la campaña de la URL actual, pero no se envía nada a Meta.
3. **Los eventos de backend** (cuenta aprobada, primera recarga, primera compra, reunión) se envían solo si la empresa viene de una solicitud con consentimiento de marketing.
4. **Ley 1581.**
   - Los formularios llevan una casilla no premarcada con enlace a `/privacidad`.
   - Cada solicitud guarda la fecha y hora (`submittedAt`) y la versión de la política aceptada (`consentPolicyVersion`).
   - Al cambiar el texto de la política, hay que actualizar `PRIVACY_POLICY_VERSION` en `src/lib/marketing/privacy.ts`.
5. **Variables de entorno solo para secretos.** Los IDs públicos y los parámetros de negocio se guardan en la base y se editan en **Administración → Configuración de marketing**.

## Flujo de atribución

```
Anuncio (utm_*, fbclid / gclid / li_fat_id)
  → visita a / o /empresas y aceptación del banner
      cookie vc_attr (90 días): { first, last }
        first: primera visita, no se sobrescribe
        last:  última visita que trajo parámetros
      cookie vc_vid: visitor_id anónimo
      con marketing: _fbp (fb.1.<ms>.<aleatorio>) y _fbc (fb.1.<ms>.<fbclid>)
  → envío del formulario
      MarketingAttribution (first/last, fbp/fbc, segmento, consentimiento)
      MarketingLead.attributionId
  → la plataforma crea la empresa (/companies)
      se enlaza la solicitud más reciente por correo o WhatsApp
      (MarketingLead.companyId y linkedAt)
```

Segmentos de la solicitud:

| Formulario | Tipo de negocio | Segmento |
|---|---|---|
| Empresas | (cualquiera) | `empresa_rewards` |
| Tiendas | Tienda de videojuegos | `tienda_gamer` |
| Tiendas | Tienda de tecnología | `tienda_tecnologia` |
| Tiendas | otro tipo | sin segmento |

## Mapa de eventos

| Evento interno | Dónde se dispara | Navegador | Servidor (CAPI) | event_id |
|---|---|---|---|---|
| `lead` | Envío del formulario guardado (`/api/leads`) | GA4 `generate_lead` + píxel `Lead` | `Lead`, `website` | UUID del navegador, el mismo en ambos |
| `whatsapp_click` | Botón de WhatsApp (`WhatsAppLink`) | GA4 `whatsapp_click` + píxel `Contact` | `Contact`, `website` (`/api/marketing/events`) | UUID del navegador, el mismo en ambos |
| `reunion_agendada` | Webhook de Cal.com `BOOKING_CREATED` (`/api/webhook/calcom`) | — | `Schedule`, `system_generated` | `reunion_agendada:<uid de la reserva>` |
| `cuenta_aprobada` | Creación de la empresa (`createCompanyForActor`) | — | `CompleteRegistration`, `system_generated` | `cuenta_aprobada:<companyId>` |
| `primera_recarga` | Primer abono confirmado (`recharge()`, manual o Bre-B) | — | `primera_recarga` (personalizado) con `value` = monto | `primera_recarga:<companyId>` |
| `primera_compra` | Primer consumo por compra de códigos o activación QR | — | `Purchase` con `value` = utilidad estimada o monto | `primera_compra:<companyId>` |

Detalles:

- **Deduplicación.** El píxel envía `eventID` y CAPI envía el mismo `event_id`, así Meta cuenta un solo evento. En el servidor, `TrackingEventLog.eventId` es único: un mismo evento nunca se envía dos veces, aunque haya reintentos o procesos en paralelo.
- **Qué cuenta como "primera".** El movimiento recibido debe ser el más antiguo de su tipo en la billetera de la empresa. Las empresas con historial anterior al lanzamiento nunca disparan estos eventos.
- **Valor de conversión.** En modo `margin` (por defecto) se envía monto × margen estimado (0,075), para que Meta optimice hacia utilidad. En modo `revenue` se envía el monto. La moneda es la de la billetera (COP).
- **Envío.** Corre después de responder (`after()` de Next) y nunca bloquea al usuario.
  - Hasta 3 intentos con backoff (0, 1 y 4 s).
  - El resultado queda en `TrackingEventLog`: `sent`, `failed` o `skipped`, más la respuesta de Meta.
  - Motivos de `skipped`: `pixel_not_configured`, `token_not_configured` y `no_user_identifier`.
- **Datos personales.** El correo y el teléfono se envían a Meta normalizados y hasheados con SHA-256. El teléfono se normaliza con indicativo 57 por defecto.
- **Versión de la API.** Graph API `v26.0`, constante `GRAPH_API_VERSION` en `src/lib/tracking/meta-capi.ts`. Revisar el changelog de Meta al actualizarla.

## Configuración manual

### Vercel
- `META_CAPI_ACCESS_TOKEN` en Production (y en Preview si se quiere probar ahí).
- `CALCOM_WEBHOOK_SECRET` en Production.
- Ver `.env.example`. No hay más variables: GTM no se usa, y los IDs públicos y el margen se guardan en la BD.

### Administración → Configuración de marketing
1. GA4 `G-…` y Cookiebot (ya existían).
2. **ID del píxel de Meta** y **Partner ID de LinkedIn**.
3. **Código de verificación de dominio de Meta**: se publica como `<meta name="facebook-domain-verification">` en la home. La página se revalida cada hora; para verlo de inmediato, hacer redeploy.
4. **Código de prueba de Meta** (`TEST…`): solo mientras se prueba. **Borrarlo antes de lanzar la pauta**, porque con él Meta no usa los eventos para optimizar.
5. **Valor de conversión** y **margen estimado**.
6. Marcar **Activar medición en Vercode**.

### Cookiebot
- La categoría *Marketing* debe estar habilitada en el banner. El píxel y LinkedIn dependen de ella.

### Meta Business Manager
1. Verificar el dominio `vercode.me`: con la meta etiqueta anterior o con un registro TXT de DNS.
2. Administrador de eventos → píxel → generar el token de Conversions API y guardarlo en Vercel.
3. En la configuración de eventos web, priorizar `Purchase`, `CompleteRegistration`, `Lead`, `Contact` y `Schedule`.
4. Crear la conversión personalizada `primera_recarga` si se quiere optimizar o reportar con ella.

### LinkedIn Campaign Manager
- El Insight Tag queda cargado (con consentimiento de marketing). Las conversiones de LinkedIn requieren crear un `conversion_id` en Campaign Manager. Mientras tanto, se pueden definir por URL de destino.

### Cal.com
- Webhook → URL `https://vercode.me/api/webhook/calcom`, evento **Booking Created** y el secreto igual a `CALCOM_WEBHOOK_SECRET`.
- La reserva solo se envía a Meta si el correo del asistente coincide con una solicitud con consentimiento de marketing.

## Cómo probar

Las cookies y etiquetas solo corren en `vercode.me` y `www.vercode.me`. En local y en las previews de Vercel no cargan, a propósito.

1. **Atribución**
   - En un perfil limpio, abrir `https://vercode.me/?utm_source=meta&utm_campaign=test&fbclid=abc` y aceptar todo el banner.
   - DevTools → Application → Cookies: `vc_attr` tiene `first` y `last` con `meta`/`test`/`abc`, y `_fbc` termina en `.abc`.
   - Abrir `https://vercode.me/empresas?utm_source=linkedin`: `first` se mantiene y `last` pasa a `linkedin`.
2. **Lead deduplicado**
   - Con el código de prueba configurado, enviar el formulario.
   - En Meta → Administrador de eventos → **Probar eventos** debe aparecer **un** `Lead`, recibido por navegador y servidor.
   - En la BD:
     ```sql
     select "eventName", status, "lastResponse" from "TrackingEventLog" order by "createdAt" desc limit 5;
     ```
3. **GA4**: DebugView muestra `generate_lead` y `whatsapp_click` sin datos de contacto.
4. **LinkedIn**: Campaign Manager → Insight Tag → el dominio aparece como verificado, tras unas horas de tráfico.
5. **Página de canje sin rastreadores**
   - Abrir `https://vercode.me/scan/<código>` con DevTools → Network: cero solicitudes a `googletagmanager`, `facebook` o `licdn`.
   - La respuesta trae la cabecera `Content-Security-Policy`.
6. **Cuenta aprobada**: crear en `/companies` una empresa de prueba con el correo o WhatsApp de la solicitud de prueba. Se ve `CompleteRegistration` en Probar eventos y la solicitud queda con `companyId`.
7. **Primera recarga y primera compra**: registrar un abono y una compra en esa empresa. Se ven `primera_recarga` y `Purchase` una sola vez; repetirlos no genera más eventos.

Pruebas automatizadas:

```bash
npm run test:growth
TEST_DATABASE_URL=postgresql://<usuario>@localhost:5432/diemsas_growth_test npm run test:growth-integration
```

## Checklist de QA de la Fase 1 (antes del 5-ene-2027)

- [ ] Dominio verificado en Meta
- [ ] Token CAPI en Vercel; píxel y LinkedIn configurados; medición activada
- [ ] Lead deduplicado (navegador + servidor = 1) en Probar eventos
- [ ] `CompleteRegistration`, `primera_recarga` y `Purchase` llegando desde una empresa de prueba
- [ ] `/scan/<código>` sin rastreadores y con CSP
- [ ] Texto de `/privacidad` revisado y aprobado
- [ ] Webhook de Cal.com probado con una reserva
- [ ] **Código de prueba de Meta borrado** antes de lanzar
