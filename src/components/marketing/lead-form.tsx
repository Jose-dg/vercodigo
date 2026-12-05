"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, MessageCircle } from "lucide-react";

import { marketingConfig } from "@/lib/marketing/config";
import { leadAttribution, newEventId, trackPersistedLead } from "@/lib/marketing/browser-analytics";
import { PRIVACY_POLICY_PATH } from "@/lib/marketing/privacy";
import { rewardsCases } from "@/lib/marketing/rewards-cases";
import { OFFER_SELECTION } from "./offer-link";
import { WhatsAppLink } from "./whatsapp-link";

const MAX_DETAILS_LENGTH = 350;

type LeadFormProps = {
  audience?: "stores" | "companies";
};

type FormStatus = "idle" | "loading" | "success" | "error";

export function LeadForm({ audience = "stores" }: LeadFormProps) {
  const [status, setStatus] = useState<FormStatus>("idle");
  const [message, setMessage] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const isCompanies = audience === "companies";

  useEffect(() => {
    function preselect(event: Event) {
      const { field, value } = (event as CustomEvent<{ field: string; value: string }>).detail;
      if (field !== (isCompanies ? "campaign" : "interest")) return;
      const select = formRef.current?.elements.namedItem(field);
      if (select instanceof HTMLSelectElement && Array.from(select.options).some((option) => option.value === value)) {
        select.value = value;
      }
    }
    window.addEventListener(OFFER_SELECTION, preselect);
    return () => window.removeEventListener(OFFER_SELECTION, preselect);
  }, [isCompanies]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setStatus("loading");
    setMessage("");

    const fields = isCompanies
      ? [["campaign", "Caso"], ["benefit", "Beneficio"], ["format", "Formato"], ["targetDate", "Fecha objetivo"], ["budget", "Presupuesto por persona (COP)"]]
      : [["interest", "Interés"]];
    const details = fields.flatMap(([name, label]) => {
      const value = String(data.get(name) ?? "").trim();
      return value ? [`${label}: ${value}`] : [];
    });
    const note = String(data.get("message") ?? "").trim();
    if (note) details.push(note);

    const eventId = newEventId();
    const payload = {
      audience,
      eventId,
      name: data.get("name"),
      role: data.get("role"),
      workEmail: data.get("workEmail"),
      whatsapp: data.get("whatsapp") ?? undefined,
      companyName: data.get("companyName"),
      country: "CO",
      businessType: data.get("businessType") ?? undefined,
      recipientCountRange: data.get("recipientCountRange") ?? undefined,
      message: details.join("\n"),
      consent: data.get("consent") === "on",
      website: data.get("website") ?? undefined,
      attribution: leadAttribution(),
    };

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "No fue posible enviar la solicitud.");
      form.reset();
      setStatus("success");
      setMessage(isCompanies ? "Recibimos tu solicitud. Revisaremos las opciones y te contactaremos." : body.message);
      if (body.persisted === true) trackPersistedLead(audience, eventId);
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "No fue posible enviar la solicitud.");
    }
  }

  return (
    <form ref={formRef} onSubmit={submit} className="marketing-lead-form grid gap-6">
      <fieldset disabled={status === "loading"} className="grid min-w-0 gap-x-8 gap-y-6 sm:grid-cols-2">
        <Field label="Nombre" name="name" autoComplete="name" required />
        <Field label="Cargo" name="role" autoComplete="organization-title" required />
        <Field label="Correo corporativo" name="workEmail" type="email" autoComplete="email" spellCheck={false} required />
        <Field label="WhatsApp" name="whatsapp" type="tel" autoComplete="tel" required={!isCompanies} />
        <Field label="Empresa" name="companyName" autoComplete="organization" required />
        {isCompanies ? (
          <SelectField
            label="Número aproximado de destinatarios"
            name="recipientCountRange"
            options={["1–20", "21–50", "51–100", "Más de 100"]}
            required
          />
        ) : (
          <SelectField
            label="Tipo de negocio"
            name="businessType"
            options={["Tienda de tecnología", "Tienda de videojuegos", "Comercio minorista", "Otro"]}
            required
          />
        )}
        {isCompanies ? (
          <>
            <SelectField label="¿A quién quieres premiar?" name="campaign" options={rewardsCases.map((item) => item.label)} />
            <SelectField label="Beneficio" name="benefit" options={["Tarjetas con mi marca", "Entretenimiento", "Por definir"]} />
            <SelectField label="Formato preferido" name="format" options={["Tarjeta física con QR", "Código por correo", "Por definir"]} />
            <Field label="Fecha objetivo (opcional)" name="targetDate" type="date" />
            <Field label="Presupuesto por persona en COP (opcional)" name="budget" inputMode="numeric" maxLength={10} pattern="[0-9]{1,10}" />
          </>
        ) : (
          <SelectField label="¿Qué te interesa?" name="interest" options={["Tarjetas con mi marca", "Entretenimiento"]} />
        )}
      </fieldset>

      <div>
        <label htmlFor={`${audience}-message`} className="marketing-field-label">Mensaje opcional</label>
        <textarea
          id={`${audience}-message`}
          name="message"
          maxLength={isCompanies ? MAX_DETAILS_LENGTH : 550}
          disabled={status === "loading"}
          rows={4}
          className="marketing-field mt-2 min-h-28 resize-y py-3"
          placeholder={isCompanies ? "Cuéntanos la ocasión o qué necesitas coordinar." : "Cuéntanos sobre tus locales o el tipo de códigos que buscas."}
        />
      </div>

      <div className="absolute -left-[10000px]" aria-hidden="true">
        <label htmlFor={`${audience}-website`}>Sitio web</label>
        <input id={`${audience}-website`} name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <label className="flex items-start gap-3 text-sm leading-6 text-[#526a6e]">
        <input
          type="checkbox"
          name="consent"
          required
          className="mt-1 size-4 rounded border-[#9eb0ad] accent-[#2457d6]"
        />
        <span>
          Autorizo a Vercode a tratar mis datos para responder esta solicitud comercial y medir sus campañas, según la{" "}
          <a href={PRIVACY_POLICY_PATH} target="_blank" rel="noopener" className="font-semibold underline underline-offset-4">política de tratamiento de datos</a>.
        </span>
      </label>

      <button
        type="submit"
        disabled={status === "loading"}
        className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#2457d6] px-6 text-sm font-semibold text-white hover:bg-[#1d46ad] disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2457d6]"
      >
        {status === "loading" && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
        {status === "loading" ? "Enviando…" : isCompanies ? "Solicitar cotización" : "Solicitar cuenta"}
      </button>

      {message && (
        <div
          role={status === "error" ? "alert" : "status"}
          className={`rounded-xl border p-4 text-sm leading-6 ${
            status === "success"
              ? "border-[#a9d4bf] bg-[#edf8f1] text-[#205c3d]"
              : "border-[#e6b8ae] bg-[#fff4f1] text-[#8f3026]"
          }`}
        >
          <div className="flex items-start gap-2">
            {status === "success" ? <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" /> : null}
            <span>{message}</span>
          </div>
          {status === "error" && marketingConfig.contact.whatsappUrl !== "#solicitar-cuenta" && (
            <WhatsAppLink href={marketingConfig.contact.whatsappUrl} placement="lead_form_error" className="mt-3 inline-flex items-center gap-2 font-semibold underline underline-offset-4">
              <MessageCircle aria-hidden="true" className="size-4" /> Escribir por WhatsApp
            </WhatsAppLink>
          )}
        </div>
      )}
    </form>
  );
}
function Field({ label, name, type = "text", ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; name: string }) {
  return (
    <div>
      <label htmlFor={name} className="marketing-field-label">{label}</label>
      <input id={name} name={name} type={type} maxLength={120} className="marketing-field mt-2" {...props} />
    </div>
  );
}

function SelectField({ label, name, options, required = false }: {
  label: string; name: string; options: string[]; required?: boolean;
}) {
  return (
    <div>
      <label htmlFor={name} className="marketing-field-label">{label}</label>
      <select id={name} name={name} required={required} className="marketing-field mt-2 bg-white text-[#12333a]">
        <option value="">Selecciona una opción</option>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
    </div>
  );
}
