# Atribución publicitaria de Vercode

> Desde dic-2026 también hay píxel de Meta, LinkedIn Insight, Conversions API y atribución first/last touch. Ver [growth-tracking.md](growth-tracking.md), que reemplaza los pasos de Meta de esta guía.

La bandeja **Administración → Solicitudes** muestra todos los registros guardados en Postgres. GA4 muestra las visitas y solicitudes de las páginas públicas que pudo medir con consentimiento.

En **Administración → Visitas** (o **Marketing** para la cuenta delegada) se pueden consultar las métricas diarias en hora de Bogotá. El informe cuenta vistas y navegadores con consentimiento desde el despliegue del módulo, con desglose por página y campaña. El estado de sesión se determina en el servidor y se guarda como un indicador, sin guardar el ID de la cuenta junto a la visita. Las altas del portal y solicitudes se cuentan aparte y pueden ocurrir sin una visita medida.

## Activación en producción

1. Crear o reutilizar el flujo web de GA4 para Vercode. Desactivar **Medición mejorada** en ese flujo para evitar eventos de formularios, vistas automáticas de navegación y recolección de URLs sin filtrar. Mantener Google Signals y la personalización publicitaria desactivados y habilitar la redacción de correos como defensa adicional.
2. Configurar en Cookiebot el grupo de dominios `vercode.me` y `www.vercode.me`, con un banner en español que solicite una elección explícita y permita rechazar o cambiar analítica y marketing. Usar el ID del grupo de dominios del script de Cookiebot.
3. En **Administración → Configuración de marketing**, asignar la cuenta activa de la persona encargada. Esa cuenta verá **Marketing** en su menú y podrá cambiar la medición. La delegación solo cubre esta configuración y se retira guardando el correo vacío.

   Ingresar el ID del flujo web `G-…`, el ID de grupo de Cookiebot y, opcionalmente, el ID numérico de la propiedad para enlazar el informe desde la bandeja. Marcar **Activar medición en Vercode** y guardar. Los cambios se leen de Postgres al abrir la página pública. Al cambiar el grupo de Cookiebot, recargar la pestaña para reiniciar su gestor de consentimiento. Los IDs son públicos. Esta integración solo requiere identificadores y enlaces UTM.

4. En GA4 marcar `generate_lead` como evento clave. Crear la dimensión personalizada de evento `audience` para desglosar tiendas y empresas. En **Informes → Adquisición → Adquisición de tráfico**, usar fuente, medio y campaña de sesión y seleccionar `generate_lead` en eventos clave.
5. Vincular Google Ads a la propiedad de GA4 y activar el etiquetado automático. Añadir un sufijo de URL final con `utm_source=google&utm_medium=cpc&utm_campaign=nombre-campana` a cada campaña. Conservar el identificador de clic al atravesar cualquier redirección.
6. En los anuncios de Facebook e Instagram usar `utm_source=facebook` o `utm_source=instagram`, `utm_medium=paid_social`, `utm_campaign=nombre-campana` y `utm_content=nombre-anuncio` (opcional `utm_term`). Meta agrega `fbclid` solo; se guarda para `_fbc` y la atribución. Mantener códigos sin espacios ni datos personales. En enlaces a la sección de solicitud, colocar el query antes del fragmento.

```text
https://www.vercode.me/?utm_source=instagram&utm_medium=paid_social&utm_campaign=cuentas-tiendas&utm_content=video-01#solicitar-cuenta
```

## Validación

- Con Tag Assistant en el dominio de producción, abrir una URL etiquetada en un perfil limpio. Comprobar que el tag de Google permanece sin cargar hasta aceptar analítica y que rechazar o retirar el consentimiento bloquea los eventos. Cookiebot gestiona el banner y la etiqueta usa la elección para aplicar Consent Mode básico.
- Con consentimiento, pasar de `/` a `/empresas`, enviar una solicitud de prueba autorizada y verificar en DebugView dos vistas y un `generate_lead`, sin datos de contacto. Confirmar en Administración la misma campaña y la ruta `/` como llegada.
- Enviar con analítica rechazada y comprobar que el registro aparece en Administración y que el navegador no envía `generate_lead`. Validar también que `/admin`, el portal y `/scan` quedan fuera de la medición.

[Documentación de Consent Mode](https://developers.google.com/tag-platform/security/concepts/consent-mode) · [Verificación con Tag Assistant](https://developers.google.com/tag-platform/security/guides/consent-debugging) · [Etiquetado y fuentes en GA4](https://support.google.com/analytics/answer/11242870)
