/** Opciones compartidas por los formularios de las landings y la API de solicitudes. */

export const STORE_TYPES = {
  gamer: "Tienda de videojuegos",
  tecnologia: "Tienda de tecnología",
} as const;
export type StoreType = keyof typeof STORE_TYPES;

export const EMPLOYEE_RANGES = ["Menos de 500", "500–999", "1.000–4.999", "5.000 o más"] as const;

/** Mensaje prellenado de WhatsApp; el ref une el chat con la campaña en el CRM. */
export function whatsappMessage(audience: "stores" | "companies", refCode?: string) {
  const base = audience === "companies"
    ? "Hola, quiero información sobre regalos para los empleados de mi empresa."
    : "Hola, quiero información para mi tienda.";
  return refCode ? `${base} [ref: ${refCode}]` : base;
}

/** Código corto sin caracteres ambiguos (sin 0/O, 1/I/L): fácil de leer y dictar. */
export const REF_CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const REF_CODE_PATTERN = /^[2-9A-HJKMNP-Z]{4}$/;

export function generateRefCode(random: (max: number) => number) {
  let code = "";
  for (let i = 0; i < 4; i += 1) code += REF_CODE_ALPHABET[random(REF_CODE_ALPHABET.length)];
  return code;
}
