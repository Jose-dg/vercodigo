"use client";

import { useState } from "react";
import { LockKeyhole, QrCode, ScanLine, Store } from "lucide-react";
import { GiftEmail } from "./gift-email";
import { trackOfferAction } from "@/lib/marketing/browser-analytics";

const stages = [
  {
    title: "Tarjeta inactiva",
    copy: "El código permanece oculto hasta que el comercio confirma la venta.",
    action: "Simular activación",
  },
  {
    title: "Activada por la tienda",
    copy: "Un operador autorizado completó la activación desde su cuenta.",
    action: "Ver código de ejemplo",
  },
  {
    title: "Código disponible",
    copy: "El comprador puede consultarlo desde la tarjeta.",
    action: "Reiniciar demostración",
  },
] as const;

export function CardDemo() {
  const [stage, setStage] = useState(0);
  const [format, setFormat] = useState<"qr" | "email">("qr");
  const current = stages[stage];
  const storeName = "Casa Lima";

  const advance = () => {
    if (stage === 0) trackOfferAction("offer_demo_start", format === "qr" ? "gift_qr" : "gift_email");
    setStage((value) => (value + 1) % stages.length);
  };

  return (
    <div id="demo-tarjetas" className="marketing-demo scroll-mt-32" aria-label="Demostración de una tarjeta regalo">
      <div className="mb-4 flex flex-wrap gap-2" aria-label="Formato de la tarjeta">
        {(["qr", "email"] as const).map((option) => (
          <button key={option} type="button" aria-pressed={format === option} className="marketing-choice"
            onClick={() => { setFormat(option); setStage(0); }}>
            {option === "qr" ? "Tarjeta física con QR" : "Código por correo"}
          </button>
        ))}
      </div>
      {format === "email" ? (
        <div className="rounded-[2rem] border border-[#cad7d4] bg-[#e7edf9] p-5 sm:p-7">
          <p className="mb-4 text-sm font-semibold text-[#526a6e]">Demostración</p>
          <div aria-live="polite">
            <GiftEmail sender={storeName} title="Tienes un regalo de Casa Lima" product="Tarjeta regalo de Casa Lima" ready={stage === 1} />
          </div>
          <button type="button" className="marketing-button-primary mt-5 w-full" onClick={() => {
            if (stage === 0) trackOfferAction("offer_demo_start", "gift_email");
            setStage(stage === 0 ? 1 : 0);
          }}>
            {stage === 0 ? "Simular envío por correo" : "Reiniciar demostración"}
          </button>
        </div>
      ) : (
      <>
      <div className="marketing-card-shell">
        <div className="flex items-center justify-between gap-4 border-b border-white/15 pb-5">
          <span className="text-lg font-semibold tracking-[-0.03em]">{storeName}</span>
          <span className="rounded-full border border-white/20 px-3 py-1 text-xs text-white/70">
            Demostración
          </span>
        </div>

        <div className="flex min-h-[225px] flex-col justify-between py-7" aria-live="polite">
          <div>
            <div className="mb-5 flex justify-between gap-4">
            <div className="flex size-12 items-center justify-center rounded-full bg-white/10">
              {stage === 0 ? (
                <LockKeyhole aria-hidden="true" />
              ) : stage === 1 ? (
                <Store aria-hidden="true" />
              ) : (
                <ScanLine aria-hidden="true" />
              )}
            </div>
            <QrCode aria-hidden="true" className="size-14 rounded-md bg-white p-2 text-[#12333a]" />
            </div>
            <p className="mb-2 text-lg font-semibold">Tarjeta regalo</p>
            <p className="text-sm text-white/60">Estado de la tarjeta</p>
            <p className="mt-1 text-2xl font-semibold tracking-[-0.035em]">{current.title}</p>
            <p className="mt-3 max-w-sm text-sm leading-6 text-white/70">{current.copy}</p>
          </div>

          {stage === 2 && (
            <div className="mt-7 rounded-xl border border-dashed border-white/35 bg-white/10 p-4">
              <p className="text-xs text-white/55">Código de demostración · no canjeable</p>
              <div className="mt-2 flex items-center justify-between gap-3">
                <code className="text-sm font-semibold tracking-[0.08em] sm:text-base">
                  VCDE-EJEMPLO-2026
                </code>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={advance}
          className="w-full rounded-xl bg-white px-4 py-3 text-sm font-semibold text-[#12333a] transition-colors hover:bg-[#e7edf9] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          {current.action}
        </button>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-2" aria-label={`Paso ${stage + 1} de 3`}>
        {stages.map((item, index) => (
          <button
            key={item.title}
            type="button"
            onClick={() => setStage(index)}
            className="group text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2457d6]"
            aria-current={stage === index ? "step" : undefined}
          >
            <span
              className={`block h-1 rounded-full ${stage === index ? "bg-[#2457d6]" : "bg-[#cad5d2]"}`}
            />
            <span className="mt-2 block text-xs text-[#526a6e]">{index + 1}</span>
          </button>
        ))}
      </div>
      </>
      )}
    </div>
  );
}
