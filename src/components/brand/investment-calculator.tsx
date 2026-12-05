"use client";

import { useId, useState } from "react";

import { fieldClass } from "./field";

const money = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
const count = new Intl.NumberFormat("es-CO");

function digits(value: string, max: number) {
  return value.replace(/\D/g, "").slice(0, max);
}

/** Inversión estimada = empleados × valor por regalo. Solo el monto del regalo: nunca margen ni costos. */
export function InvestmentCalculator() {
  const uid = useId();
  const [employees, setEmployees] = useState("100");
  const [giftValue, setGiftValue] = useState("50000");
  const people = Number(employees || 0);
  const value = Number(giftValue || 0);
  const total = people * value;

  return (
    <div className="rounded-vc-lg border border-vc-line bg-vc-surface-raised p-vc-6">
      <div className="grid gap-vc-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${uid}-employees`} className="vc-small block font-bold text-vc-ink">Número de empleados</label>
          <input
            id={`${uid}-employees`} inputMode="numeric" autoComplete="off" value={employees}
            onChange={(event) => setEmployees(digits(event.target.value, 6))} className={fieldClass("mt-vc-2")}
          />
        </div>
        <div>
          <label htmlFor={`${uid}-value`} className="vc-small block font-bold text-vc-ink">Valor por regalo (COP)</label>
          <input
            id={`${uid}-value`} inputMode="numeric" autoComplete="off" value={giftValue}
            onChange={(event) => setGiftValue(digits(event.target.value, 9))} className={fieldClass("mt-vc-2")}
          />
        </div>
      </div>
      <dl className="mt-vc-6 grid gap-vc-4 border-t border-vc-line pt-vc-6 sm:grid-cols-2" aria-live="polite">
        <div>
          <dt className="vc-label text-vc-ink-muted">Regalos</dt>
          <dd className="vc-h1 mt-vc-2 text-vc-ink">{count.format(people)}</dd>
        </div>
        <div>
          <dt className="vc-label text-vc-ink-muted">Inversión estimada</dt>
          <dd className="vc-h1 mt-vc-2 text-vc-ink">{money.format(total)}</dd>
        </div>
      </dl>
      <p className="vc-small mt-vc-4 text-vc-ink-muted">
        Valor de referencia antes de impuestos. La propuesta final depende del catálogo y de la fecha de entrega.
      </p>
    </div>
  );
}
