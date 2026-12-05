"use client";

import { CalendarDays } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "./button";

type CalApi = ((...args: unknown[]) => void) & { loaded?: boolean; q?: unknown[][]; ns?: Record<string, unknown> };
declare global {
  interface Window { Cal?: CalApi }
}

const EMBED_SRC = "https://app.cal.com/embed/embed.js";

/** Cola mínima del snippet oficial de Cal.com: guarda llamadas hasta que carga embed.js. */
function calQueue(): CalApi {
  if (window.Cal) return window.Cal;
  const cal: CalApi = Object.assign((...args: unknown[]) => {
    if (!cal.loaded) {
      cal.loaded = true;
      const script = document.createElement("script");
      script.src = EMBED_SRC;
      script.async = true;
      document.head.appendChild(script);
    }
    cal.q!.push(args);
  }, { q: [] as unknown[][], ns: {} });
  window.Cal = cal;
  return cal;
}

/**
 * Agenda de Cal.com embebida. El script de terceros solo se descarga cuando la
 * persona pide ver los horarios (no afecta la carga ni mide a quien no agenda).
 * El color principal se lee del token --vc-brand: el código no contiene hex.
 */
export function CalEmbed({ calLink }: { calLink: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  function show() {
    if (open || !container.current) return;
    setOpen(true);
    const brand = getComputedStyle(container.current).getPropertyValue("--vc-brand").trim();
    const cal = calQueue();
    cal("init", { origin: "https://app.cal.com" });
    cal("inline", { elementOrSelector: container.current, calLink, layout: "month_view", config: { theme: "light" } });
    cal("ui", { theme: "light", hideEventTypeDetails: false, layout: "month_view", ...(brand ? { cssVarsPerTheme: { light: { "cal-brand": brand } } } : {}) });
  }

  return (
    <div className="rounded-vc-lg border border-vc-line bg-vc-surface-raised p-vc-6">
      {!open && (
        <div className="flex flex-col items-start gap-vc-4">
          <p className="vc-body text-vc-ink-muted">Elige el día y la hora que te sirvan para conversar con el equipo comercial.</p>
          <Button variant="primary" onClick={show}>
            <CalendarDays aria-hidden="true" className="size-5" /> Ver horarios disponibles
          </Button>
          <p className="vc-small text-vc-ink-muted">La agenda la presta Cal.com; al abrirla se cargan sus servicios.</p>
        </div>
      )}
      <div ref={container} className={open ? "min-h-[600px] w-full overflow-auto" : "hidden"} />
    </div>
  );
}
