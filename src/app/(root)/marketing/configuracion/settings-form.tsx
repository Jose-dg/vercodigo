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
  const [result, save, pending] = useActionState(updateMeasurement, initial);
  const fields = [
    { key: "measurementId", label: "ID de medición de Google Analytics", placeholder: "G-XXXXXXXXXX" },
    { key: "propertyId", label: "ID de propiedad de Google Analytics", placeholder: "123456789" },
    { key: "cookiebotId", label: "ID del grupo de dominios de Cookiebot", placeholder: "00000000-0000-0000-0000-000000000000" },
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
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="enabled" checked={draft.enabled} onChange={(event) => setDraft({ ...draft, enabled: event.target.checked })} />
        Activar medición en Vercode
      </label>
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
