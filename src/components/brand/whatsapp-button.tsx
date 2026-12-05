"use client";

import { MessageCircle } from "lucide-react";
import type { MouseEvent, ReactNode } from "react";

import { leadAttribution, newEventId, trackWhatsAppClick } from "@/lib/marketing/browser-analytics";
import { whatsappMessage, type StoreType } from "@/lib/marketing/lead-options";
import { buttonClass, type ButtonVariant } from "./button";

type Props = {
  /** Número de ventas (solo dígitos). Vacío: el botón lleva a fallbackHref. */
  phone: string;
  audience: "stores" | "companies";
  storeType?: StoreType;
  /** Ubicación del botón para el evento whatsapp_click (snake_case). */
  placement: string;
  variant?: ButtonVariant;
  fallbackHref: string;
  className?: string;
  children?: ReactNode;
};

/** Espera máxima por el ref antes de abrir WhatsApp sin él: el contacto nunca se bloquea. */
const REF_TIMEOUT_MS = 1500;

function chatUrl(phone: string, text: string) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

async function requestRefCode(body: object) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REF_TIMEOUT_MS);
  try {
    const response = await fetch("/api/marketing/whatsapp", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      signal: controller.signal, keepalive: true,
    });
    if (!response.ok) return undefined;
    const data = await response.json() as { refCode?: string };
    return data.refCode;
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * CTA de WhatsApp: antes de abrir el chat crea el lead con un código corto (ref) y su
 * atribución, y registra whatsapp_click (GA4 + píxel; la API envía Contact por CAPI con
 * el mismo event_id). El ref va en el mensaje para unir el chat con la campaña.
 */
export function WhatsAppButton({ phone, audience, storeType, placement, variant = "action", fallbackHref, className, children }: Props) {
  const href = phone ? chatUrl(phone, whatsappMessage(audience)) : fallbackHref;

  async function open(event: MouseEvent<HTMLAnchorElement>) {
    if (!phone || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    const eventId = newEventId();
    let refCode: string | undefined;
    try {
      trackWhatsAppClick(placement, eventId);
      refCode = await requestRefCode({ eventId, placement, audience, storeType, attribution: leadAttribution() });
    } catch {
      // La medición nunca bloquea el contacto.
    }
    window.location.assign(chatUrl(phone, whatsappMessage(audience, refCode)));
  }

  return (
    <a href={href} onClick={open} className={buttonClass(variant, className)}>
      <MessageCircle aria-hidden="true" className="size-5" />
      {children ?? "Escribir por WhatsApp"}
    </a>
  );
}
