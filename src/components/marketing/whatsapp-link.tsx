"use client";

import type { AnchorHTMLAttributes, MouseEvent } from "react";

import { leadAttribution, marketingAllowed, newEventId, trackWhatsAppClick } from "@/lib/marketing/browser-analytics";

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; placement: string };

/**
 * Enlace a WhatsApp que registra whatsapp_click (GA4 + píxel + CAPI con el mismo
 * event_id) antes de abrir el chat. Sin consentimiento solo navega.
 */
export function WhatsAppLink({ href, placement, onClick, children, ...props }: Props) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    try {
      const eventId = newEventId();
      trackWhatsAppClick(placement, eventId);
      if (marketingAllowed()) {
        // keepalive: la solicitud sobrevive aunque el navegador abra la app de WhatsApp.
        void fetch("/api/marketing/events", {
          method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true,
          body: JSON.stringify({ event: "whatsapp_click", eventId, placement, attribution: leadAttribution() }),
        }).catch(() => undefined);
      }
    } catch {
      // La medición nunca bloquea el contacto.
    }
  }
  return <a href={href} onClick={handleClick} {...props}>{children}</a>;
}
