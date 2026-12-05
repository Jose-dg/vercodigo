"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { buttonClass } from "./button";
import { fieldClass } from "./field";

/** Consulta de tarjeta: navega a /scan/<id>. Esta página nunca envía el id a terceros. */
export function RedemptionLookup() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = value.trim().toUpperCase().replace(/\s+/g, "");
    if (!/^[2-9A-HJ-NP-Z]{8}$/.test(normalized)) {
      setError("Revisa el identificador impreso en la tarjeta.");
      return;
    }
    router.push(`/scan/${encodeURIComponent(normalized)}`);
  }

  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor="card-id" className="vc-body font-bold text-vc-ink">¿Ya tienes una tarjeta? Consulta tu código</label>
      <p id="card-id-help" className="vc-small mt-vc-2 text-vc-ink-muted">
        Ingresa el identificador de 8 caracteres impreso junto al QR. No incluye cero, O, uno, I ni L.
      </p>
      <div className="mt-vc-2 flex flex-col gap-vc-2 sm:flex-row">
        <input
          id="card-id"
          name="card-id"
          value={value}
          onChange={(event) => { setValue(event.target.value); setError(""); }}
          autoComplete="off"
          spellCheck={false}
          placeholder="Ej. 2AB4C6DE"
          aria-describedby={error ? "card-id-help card-id-error" : "card-id-help"}
          aria-invalid={Boolean(error)}
          className={fieldClass("font-vc-mono uppercase tracking-[0.08em] sm:flex-1")}
        />
        <button type="submit" className={buttonClass("secondary")}>
          Consultar tarjeta <ArrowRight aria-hidden="true" className="size-4" />
        </button>
      </div>
      {error && <p id="card-id-error" role="alert" className="vc-small mt-vc-2 text-vc-danger">{error}</p>}
    </form>
  );
}
