"use client";

import { useActionState, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { MeasurementSettings } from "@/lib/marketing/measurement-settings";
import { updateMeasurement, updateMeasurementEditor } from "./actions";

const initial = { ok: false, message: "" };

function Feedback({ result }: { result: typeof initial }) {
  if (!result.message) return null;
  return <p role={result.ok ? "status" : "alert"} className={result.ok ? "text-sm text-muted-foreground" : "text-sm text-destructive"}>{result.message}</p>;
}

export function MeasurementForm({ settings }: { settings: MeasurementSettings }) {
  const [draft, setDraft] = useState(settings);
  const [margin, setMargin] = useState(String(settings.estimatedMargin));
  const [result, save, pending] = useActionState(updateMeasurement, initial);
  const fields = [
    { key: "measurementId", label: "ID de medición de Google Analytics", placeholder: "G-XXXXXXXXXX" },
    { key: "propertyId", label: "ID de propiedad de Google Analytics", placeholder: "123456789" },
    { key: "cookiebotId", label: "ID del grupo de dominios de Cookiebot", placeholder: "00000000-0000-0000-0000-000000000000" },
  ] as const;
  const adFields = [
    { key: "metaPixelId", label: "ID del píxel de Meta", placeholder: "123456789012345" },
    { key: "metaDomainVerification", label: "Código de verificación de dominio de Meta", placeholder: "abc123def456ghi789" },
    { key: "metaTestEventCode", label: "Código de prueba de Meta (solo mientras pruebas)", placeholder: "TEST12345" },
    { key: "linkedinPartnerId", label: "Partner ID de LinkedIn Insight", placeholder: "1234567" },
  ] as const;
  return (
    <form action={save} className="space-y-4 rounded-lg border p-5">
      <h2 className="font-semibold">Google Analytics y consentimiento</h2>
      {fields.map((field) => (
        <label key={field.key} className="block space-y-1 text-sm">
          <span>{field.label}</span>
          <Input name={field.key} maxLength={36} placeholder={field.placeholder} value={draft[field.key]}
            onChange={(event) => setDraft({ ...draft, [field.key]: event.target.value })} autoComplete="off" spellCheck={false} />
        </label>
      ))}
      <p className="text-sm text-muted-foreground">El ID de propiedad es opcional y habilita el enlace al informe en la bandeja.</p>
      <h2 className="pt-2 font-semibold">Meta y LinkedIn</h2>
      <p className="text-sm text-muted-foreground">El píxel y LinkedIn solo cargan con consentimiento de marketing y nunca en la página de canje. El token de Conversions API se configura como secreto en Vercel.</p>
      {adFields.map((field) => (
        <label key={field.key} className="block space-y-1 text-sm">
          <span>{field.label}</span>
          <Input name={field.key} maxLength={64} placeholder={field.placeholder} value={draft[field.key]}
            onChange={(event) => setDraft({ ...draft, [field.key]: event.target.value })} autoComplete="off" spellCheck={false} />
        </label>
      ))}
      <p className="text-sm text-muted-foreground">Borra el código de prueba antes de lanzar la pauta: con él, Meta no usa los eventos para optimizar.</p>
      <label className="block space-y-1 text-sm">
        <span>Valor de conversión enviado a Meta</span>
        <select name="conversionValueMode" value={draft.conversionValueMode} className="h-9 w-full rounded-md border bg-transparent px-3"
          onChange={(event) => setDraft({ ...draft, conversionValueMode: event.target.value as MeasurementSettings["conversionValueMode"] })}>
          <option value="margin">Utilidad estimada (monto × margen)</option>
          <option value="revenue">Monto de la compra</option>
        </select>
      </label>
      <label className="block space-y-1 text-sm">
        <span>Margen estimado (0 a 1, ej. 0.075 = 7,5 %)</span>
        <Input name="estimatedMargin" inputMode="decimal" maxLength={8} value={margin}
          onChange={(event) => setMargin(event.target.value)} autoComplete="off" />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="enabled" checked={draft.enabled} onChange={(event) => setDraft({ ...draft, enabled: event.target.checked })} />
        Activar medición en Vercode
      </label>
      <h2 className="pt-2 font-semibold">Landings</h2>
      <label className="block space-y-1 text-sm">
        <span>Agenda de Cal.com para /empresas (usuario/evento)</span>
        <Input name="calcomLink" maxLength={120} placeholder="vercode/reunion" value={draft.calcomLink}
          onChange={(event) => setDraft({ ...draft, calcomLink: event.target.value })} autoComplete="off" spellCheck={false} />
      </label>
      <label className="block space-y-1 text-sm">
        <span>Enlace del Calendario de bienestar 2027 (archivo descargable)</span>
        <Input name="wellbeingCalendarUrl" type="url" maxLength={500} placeholder="https://…/calendario-bienestar-2027.pdf" value={draft.wellbeingCalendarUrl}
          onChange={(event) => setDraft({ ...draft, wellbeingCalendarUrl: event.target.value })} autoComplete="off" spellCheck={false} />
      </label>
      <p className="text-sm text-muted-foreground">Sin enlace, la sección de descarga no aparece en /empresas.</p>
      <Button type="submit" disabled={pending}>{pending ? "Guardando…" : "Guardar configuración"}</Button>
      <Feedback result={result} />
    </form>
  );
}

export function MeasurementEditorForm({ currentEmail }: { currentEmail: string }) {
  const [email, setEmail] = useState(currentEmail);
  const [result, save, pending] = useActionState(updateMeasurementEditor, initial);
  return (
    <form action={save} className="space-y-4 rounded-lg border p-5">
      <h2 className="font-semibold">Encargado de marketing</h2>
      <p className="text-sm text-muted-foreground">Asigna una cuenta activa de Vercode. Tendrá acceso a la configuración de medición. Guarda el campo vacío para retirar el acceso delegado.</p>
      <label className="block space-y-1 text-sm">
        <span>Correo de la cuenta</span>
        <Input type="email" name="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="off" />
      </label>
      <Button type="submit" variant="outline" disabled={pending}>{pending ? "Guardando…" : "Guardar acceso"}</Button>
      <Feedback result={result} />
    </form>
  );
}
