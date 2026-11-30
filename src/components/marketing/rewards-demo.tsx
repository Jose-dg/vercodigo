"use client";

import { useEffect, useState } from "react";
import { Check, Clock3, TriangleAlert } from "lucide-react";
import { trackOfferAction } from "@/lib/marketing/browser-analytics";
import { rewardsCases } from "@/lib/marketing/rewards-cases";
import { GiftEmail } from "./gift-email";

const steps = ["Validar lista", "Asignar código", "Enviar"];

export function RewardsDemo() {
  const [caseIndex, setCaseIndex] = useState(0);
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState<"idle" | "playing" | "paused" | "manual">("idle");
  const example = rewardsCases[caseIndex];
  const complete = step === steps.length;
  const firstStatus = complete ? "Enviado" : step === 2 ? "Código asignado" : step === 1 ? "Validado" : "Por validar";
  const secondStatus = step >= 2 ? "En proceso" : step === 1 ? "Validado" : "Por validar";

  useEffect(() => {
    if (mode !== "playing" || complete) return;
    const timer = window.setTimeout(() => setStep(step + 1), 1250);
    return () => window.clearTimeout(timer);
  }, [step, mode, complete]);

  function togglePlayback() {
    if (mode === "playing" && !complete) {
      setMode("paused");
      return;
    }
    if (complete) setStep(0);
    if (mode === "idle" || complete) trackOfferAction("offer_demo_start", example.id);
    setMode("playing");
  }

  function advanceManually() {
    if (mode === "idle" || complete) trackOfferAction("offer_demo_start", example.id);
    setMode("manual");
    setStep(complete ? 1 : step + 1);
  }

  return (
    <section id="demo-rewards" aria-labelledby="rewards-demo-title" className="min-w-0 scroll-mt-32 rounded-[2rem] border border-[#cad7d4] bg-[#e7edf9] p-4 sm:p-7">
      <h2 id="rewards-demo-title" className="text-lg font-semibold">Demostración de entrega</h2>
      <p className="mt-1 text-sm text-[#526a6e]">Datos de ejemplo</p>
      <div className="my-5 flex flex-wrap gap-2" role="group" aria-label="Caso de ejemplo">
        {rewardsCases.map((item, index) => (
          <button key={item.id} type="button" aria-pressed={index === caseIndex} className="marketing-choice"
            onClick={() => { setCaseIndex(index); setStep(0); setMode("idle"); }}>
            {item.label}
          </button>
        ))}
      </div>
      <ol className="mb-4 grid grid-cols-3 gap-2 text-xs font-semibold" aria-label="Pasos de entrega">
        {steps.map((label, index) => (
          <li key={label} aria-current={step === index + 1 ? "step" : undefined}
            className={`border-t-2 pt-2 motion-safe:transition-colors ${step >= index + 1 ? "border-[#2457d6] text-[#244aa6]" : "border-[#aebdce] text-[#526a6e]"}`}>
            {label}
          </li>
        ))}
      </ol>
      <div className="sr-only" aria-live="polite">
        {step > 0 ? `${steps[step - 1]}. ${example.recipients[0]}: ${firstStatus}. ${example.recipients[1]}: ${secondStatus}. Se detectó un duplicado.` : "Lista preparada para validar."}
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_1.12fr]">
        <div className="rounded-xl border border-[#ccd9d5] bg-white p-4">
          <h3 className="text-sm font-semibold">Lista de destinatarios</h3>
          <ul className="mt-3 divide-y divide-[#dce5e2] border-t border-[#dce5e2] text-sm">
            <li className="py-2.5"><span>{example.recipients[0]}</span><span className={`mt-1 flex items-center gap-1 text-xs ${complete ? "text-[#205c3d]" : "text-[#526a6e]"}`}>{complete && <Check aria-hidden="true" className="size-3.5" />}{firstStatus}</span></li>
            <li className="py-2.5"><span>{example.recipients[1]}</span><span className="mt-1 flex items-center gap-1 text-xs text-[#526a6e]">{step >= 2 && <Clock3 aria-hidden="true" className="size-3.5" />}{secondStatus}</span></li>
            <li className="py-2.5"><span>{example.recipients[0]}</span><span className={`mt-1 flex items-center gap-1 text-xs ${step > 0 ? "text-[#8a5b13]" : "text-[#526a6e]"}`}>{step > 0 && <TriangleAlert aria-hidden="true" className="size-3.5" />}{step > 0 ? "Duplicado · Requiere revisión" : "Por validar"}</span></li>
          </ul>
        </div>
        <GiftEmail sender={example.sender} title={example.title} product={example.product} ready={step >= 2} />
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" className="marketing-button-primary" onClick={togglePlayback}>
          {complete ? "Repetir simulación" : mode === "playing" ? "Pausar" : mode === "paused" ? "Continuar" : "Simular entrega"}
        </button>
        <button type="button" className="marketing-button-secondary" onClick={advanceManually}>
          {mode === "manual" && !complete ? "Siguiente paso" : "Ver paso a paso"}
        </button>
      </div>
    </section>
  );
}
