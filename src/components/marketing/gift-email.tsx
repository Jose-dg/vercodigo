import { Gift, Mail } from "lucide-react";

export function GiftEmail({ sender, title, product, ready }: {
  sender: string;
  title: string;
  product: string;
  ready: boolean;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-[#ccd9d5] bg-white text-[#12333a] shadow-sm">
      <div className="flex items-center gap-2 border-b border-[#dce5e2] px-4 py-3 text-xs font-medium text-[#526a6e]">
        <Mail aria-hidden="true" className="size-4 shrink-0" /> Correo de ejemplo
      </div>
      <div className="p-4 sm:p-5">
        <p className="text-xs text-[#526a6e]">De: {sender}</p>
        <div className="mt-3 flex items-start gap-2">
          <Gift aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-[#2457d6]" />
          <p className="text-lg font-semibold leading-tight">{title}</p>
        </div>
        <p className="mt-2 text-sm">{product}</p>
        <div className="mt-4 rounded-lg bg-[#f2f5f2] p-3 text-sm font-medium">
          {ready ? "Código de ejemplo · •••• ••••" : "Código pendiente de envío"}
        </div>
        <p className="mt-3 text-xs leading-5 text-[#526a6e]">Consulta las instrucciones de canje del beneficio en el correo.</p>
      </div>
    </div>
  );
}
