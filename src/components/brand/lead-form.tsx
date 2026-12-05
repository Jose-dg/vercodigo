"use client";

import { CheckCircle2, Loader2 } from "lucide-react";
import { useId, useState, type FormEvent } from "react";

import { leadAttribution, newEventId, trackPersistedLead } from "@/lib/marketing/browser-analytics";
import { EMPLOYEE_RANGES, type StoreType } from "@/lib/marketing/lead-options";
import { PRIVACY_POLICY_PATH } from "@/lib/marketing/privacy";
import { Button } from "./button";
import { SelectField, TextField } from "./field";
import { WhatsAppButton } from "./whatsapp-button";

type LeadFormProps =
  | { form: "store"; storeType?: StoreType; whatsappPhone: string; submitLabel?: string }
  | { form: "company"; whatsappPhone: string; submitLabel?: string }
  /** Descarga del Calendario de bienestar: al guardar muestra el enlace al archivo. */
  | { form: "resource"; downloadUrl: string; whatsappPhone: string; submitLabel?: string };

type Status = "idle" | "loading" | "success" | "error";
type FieldErrors = Partial<Record<string, string[]>>;

const FIELDS = {
  store: ["name", "storeName", "whatsapp", "city"],
  company: ["name", "role", "workEmail", "companyName", "employeeRange"],
  resource: ["name", "workEmail", "companyName"],
} as const;

const FIELD_ERRORS: Record<string, string> = {
  name: "Escribe tu nombre.",
  storeName: "Escribe el nombre de tu tienda.",
  whatsapp: "Escribe un número de WhatsApp válido.",
  city: "Escribe tu ciudad.",
  role: "Escribe tu cargo.",
  workEmail: "Escribe un correo válido.",
  companyName: "Escribe el nombre de la empresa.",
  employeeRange: "Selecciona el número de empleados.",
};

const SUBMIT = { store: "Solicitar cuenta", company: "Solicitar propuesta", resource: "Descargar calendario" } as const;

/**
 * Formularios de las landings. Validación en el servidor (/api/leads), honeypot,
 * autorización de datos sin premarcar y evento Lead con el mismo event_id que CAPI.
 */
export function LeadForm(props: LeadFormProps) {
  const uid = useId();
  const id = (name: string) => `${uid}-${name}`;
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const audience = props.form === "store" ? "stores" : "companies";
  const error = (name: string) => errors[name]?.length ? FIELD_ERRORS[name] : undefined;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const data = new FormData(formElement);
    setStatus("loading");
    setMessage("");
    setErrors({});

    const eventId = newEventId();
    const payload: Record<string, unknown> = {
      form: props.form,
      eventId,
      consent: data.get("consent") === "on",
      website: String(data.get("website") ?? "") || undefined,
      attribution: leadAttribution(),
      ...Object.fromEntries(FIELDS[props.form].map((name) => [name, String(data.get(name) ?? "")])),
    };
    if (props.form === "store" && props.storeType) payload.storeType = props.storeType;

    try {
      const response = await fetch("/api/leads", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      const body = await response.json() as { message?: string; persisted?: boolean; fieldErrors?: FieldErrors };
      if (!response.ok) {
        if (body.fieldErrors) setErrors(body.fieldErrors);
        throw new Error(body.message || "No fue posible enviar la solicitud.");
      }
      formElement.reset();
      setStatus("success");
      setMessage(props.form === "resource" ? "Listo. Tu calendario está disponible." : body.message ?? "Recibimos tu solicitud.");
      if (body.persisted === true) trackPersistedLead(audience, eventId);
    } catch (caught) {
      setStatus("error");
      setMessage(caught instanceof Error ? caught.message : "No fue posible enviar la solicitud.");
    }
  }

  const loading = status === "loading";
  return (
    <form onSubmit={submit} noValidate className="grid gap-vc-6">
      <fieldset disabled={loading} className="grid min-w-0 gap-vc-4 sm:grid-cols-2">
        <legend className="sr-only">Datos de contacto</legend>
        <TextField id={id("name")} name="name" label="Nombre" autoComplete="name" required error={error("name")} />
        {props.form === "store" && <>
          <TextField id={id("storeName")} name="storeName" label="Nombre de la tienda" autoComplete="organization" required error={error("storeName")} />
          <TextField id={id("whatsapp")} name="whatsapp" label="WhatsApp" type="tel" inputMode="tel" autoComplete="tel" maxLength={40} required error={error("whatsapp")} />
          <TextField id={id("city")} name="city" label="Ciudad" autoComplete="address-level2" maxLength={80} required error={error("city")} />
        </>}
        {props.form === "company" && <>
          <TextField id={id("role")} name="role" label="Cargo" autoComplete="organization-title" required error={error("role")} />
          <TextField id={id("workEmail")} name="workEmail" label="Correo corporativo" type="email" autoComplete="email" spellCheck={false} maxLength={160} required error={error("workEmail")} />
          <TextField id={id("companyName")} name="companyName" label="Empresa" autoComplete="organization" maxLength={160} required error={error("companyName")} />
          <SelectField id={id("employeeRange")} name="employeeRange" label="Número de empleados" options={EMPLOYEE_RANGES} required error={error("employeeRange")} className="sm:col-span-2" />
        </>}
        {props.form === "resource" && <>
          <TextField id={id("workEmail")} name="workEmail" label="Correo corporativo" type="email" autoComplete="email" spellCheck={false} maxLength={160} required error={error("workEmail")} />
          <TextField id={id("companyName")} name="companyName" label="Empresa" autoComplete="organization" maxLength={160} required error={error("companyName")} className="sm:col-span-2" />
        </>}
      </fieldset>

      {/* Honeypot: invisible para personas; un bot que lo llene recibe 201 y no se guarda nada. */}
      <div className="absolute -left-[10000px]" aria-hidden="true">
        <label htmlFor={id("website")}>Sitio web</label>
        <input id={id("website")} name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <label className="vc-small flex items-start gap-vc-2 text-vc-ink-muted">
        <input type="checkbox" name="consent" required className="vc-focus mt-0.5 size-5 shrink-0 accent-vc-brand" />
        <span>
          Autorizo a Vercode a tratar mis datos para responder esta solicitud y medir sus campañas, según la{" "}
          <a href={PRIVACY_POLICY_PATH} target="_blank" rel="noopener" className="vc-focus font-bold text-vc-brand underline underline-offset-4">
            política de tratamiento de datos
          </a>.
        </span>
      </label>

      <Button type="submit" variant="primary" disabled={loading} className="sm:justify-self-start">
        {loading && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
        {loading ? "Enviando…" : props.submitLabel ?? SUBMIT[props.form]}
      </Button>

      <div aria-live="polite">
        {message && status === "success" && (
          <div role="status" className="vc-body flex flex-wrap items-center gap-vc-2 rounded-vc-md border border-vc-line bg-vc-surface-raised p-vc-4 text-vc-success">
            <CheckCircle2 aria-hidden="true" className="size-5 shrink-0" />
            <span>{message}</span>
            {props.form === "resource" && (
              <a href={props.downloadUrl} target="_blank" rel="noopener" className="vc-focus font-bold text-vc-brand underline underline-offset-4">
                Descargar Calendario de bienestar 2027
              </a>
            )}
          </div>
        )}
        {message && status === "error" && (
          <div role="alert" className="vc-body rounded-vc-md border border-vc-danger bg-vc-surface-raised p-vc-4 text-vc-danger">
            <p>{message}</p>
            {props.whatsappPhone && Object.keys(errors).length === 0 && (
              <WhatsAppButton
                phone={props.whatsappPhone} audience={audience} storeType={props.form === "store" ? props.storeType : undefined}
                placement="lead_form_error" variant="secondary" fallbackHref="#" className="mt-vc-4"
              />
            )}
          </div>
        )}
      </div>
    </form>
  );
}
