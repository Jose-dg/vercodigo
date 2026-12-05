import type { InputHTMLAttributes, SelectHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

/** Campo de formulario: borde ink-muted (3:1 con el fondo), radio md, alto 44 px. */
export function fieldClass(className?: string) {
  return cn(
    "vc-focus vc-body min-h-11 w-full min-w-0 rounded-vc-md border border-vc-ink-muted bg-vc-surface-raised px-vc-4 text-vc-ink",
    "placeholder:text-vc-ink-muted aria-[invalid=true]:border-vc-danger",
    className,
  );
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; error?: string };

export function TextField({ id, label, error, className, ...props }: FieldProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="vc-small block font-bold text-vc-ink">{label}</label>
      <input
        id={id}
        maxLength={120}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={fieldClass("mt-vc-2")}
        {...props}
      />
      {error && <p id={`${id}-error`} className="vc-small mt-vc-2 text-vc-danger">{error}</p>}
    </div>
  );
}

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & { id: string; label: string; options: readonly string[]; error?: string };

export function SelectField({ id, label, options, error, className, ...props }: SelectProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="vc-small block font-bold text-vc-ink">{label}</label>
      <select
        id={id}
        defaultValue=""
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={fieldClass("mt-vc-2")}
        {...props}
      >
        <option value="" disabled>Selecciona una opción</option>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
      {error && <p id={`${id}-error`} className="vc-small mt-vc-2 text-vc-danger">{error}</p>}
    </div>
  );
}
