import type { Metadata } from "next";

import { MarketingFooter } from "@/components/marketing/site-footer";
import { MarketingHeader } from "@/components/marketing/site-header";
import { marketingConfig } from "@/lib/marketing/config";
import { PRIVACY_POLICY_VERSION } from "@/lib/marketing/privacy";

export const metadata: Metadata = {
  title: "Política de tratamiento de datos personales | Vercode",
  description: "Cómo Vercode recolecta, usa y protege los datos personales de sus clientes y prospectos comerciales en Colombia.",
  alternates: { canonical: "/privacidad" },
};

/*
 * BORRADOR para revisión legal (Ley 1581 de 2012 y Decreto 1377 de 2013, compilado
 * en el Decreto 1074 de 2015). Al cambiar el texto, actualizar PRIVACY_POLICY_VERSION:
 * cada solicitud guarda la versión que aceptó.
 */
export default function PrivacyPage() {
  const { legalName, taxId, address } = marketingConfig.company;
  const email = marketingConfig.contact.email;
  const controller = legalName || "Vercode";
  return (
    <div className="marketing-page">
      <MarketingHeader />
      <main className="marketing-container max-w-3xl py-12 text-[#12333a]">
        <h1 className="text-3xl font-bold tracking-[-0.04em] sm:text-4xl">Política de tratamiento de datos personales</h1>
        <p className="mt-3 text-sm text-[#526a6e]">Versión {PRIVACY_POLICY_VERSION}</p>

        <div className="mt-8 space-y-8 text-base leading-7 text-[#35565b] [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-[#12333a] [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6">
          <section>
            <h2>1. Responsable del tratamiento</h2>
            <p className="mt-2">
              {controller}{taxId ? `, NIT ${taxId}` : ""}{address ? `, con domicilio en ${address}` : ""}, en adelante
              &quot;Vercode&quot;, es responsable del tratamiento de los datos personales recolectados a través de vercode.me y de sus canales comerciales.
              {email ? <> Contacto: <a className="underline" href={`mailto:${email}`}>{email}</a>.</> : null}
            </p>
          </section>

          <section>
            <h2>2. Datos que recolectamos</h2>
            <ul className="mt-2">
              <li>Datos de contacto comercial: nombre, cargo, correo corporativo, número de WhatsApp, empresa y ciudad.</li>
              <li>Información del negocio que usted comparte en los formularios (tipo de negocio, número aproximado de destinatarios, mensaje).</li>
              <li>Datos de navegación y campaña, solo si usted los acepta en el banner de cookies: página de llegada, origen de la visita, parámetros de campaña e identificadores de clic de plataformas publicitarias.</li>
            </ul>
            <p className="mt-2">Vercode no solicita datos sensibles ni datos de niñas, niños o adolescentes en sus formularios comerciales.</p>
          </section>

          <section>
            <h2>3. Finalidades</h2>
            <ul className="mt-2">
              <li>Responder su solicitud, contactarle por correo, teléfono o WhatsApp y evaluar la apertura de una cuenta comercial.</li>
              <li>Prestar los servicios contratados y gestionar la relación comercial.</li>
              <li>Medir la efectividad de nuestras campañas publicitarias. Para ello podemos compartir con plataformas como Meta (Facebook e Instagram), Google y LinkedIn identificadores de campaña y su correo y teléfono cifrados con un algoritmo irreversible (hash SHA-256). Esto solo ocurre si usted acepta las cookies de marketing.</li>
              <li>Cumplir obligaciones legales y atender requerimientos de autoridades.</li>
            </ul>
          </section>

          <section>
            <h2>4. Derechos del titular</h2>
            <p className="mt-2">Como titular de los datos usted puede:</p>
            <ul className="mt-2">
              <li>Conocer, actualizar y rectificar sus datos.</li>
              <li>Solicitar prueba de la autorización otorgada.</li>
              <li>Ser informado sobre el uso que se ha dado a sus datos.</li>
              <li>Revocar la autorización o solicitar la supresión de sus datos cuando no exista un deber legal o contractual de conservarlos.</li>
              <li>Presentar quejas ante la Superintendencia de Industria y Comercio.</li>
              <li>Acceder gratuitamente a sus datos.</li>
            </ul>
          </section>

          <section>
            <h2>5. Consultas y reclamos</h2>
            <p className="mt-2">
              Puede ejercer sus derechos escribiendo a {email ? <a className="underline" href={`mailto:${email}`}>{email}</a> : "nuestro correo de contacto"}.
              Las consultas se responden en un máximo de diez (10) días hábiles y los reclamos en un máximo de quince (15) días hábiles, según la Ley 1581 de 2012.
              Puede retirar en cualquier momento el consentimiento de cookies desde el enlace &quot;Preferencias de cookies&quot; al pie de la página.
            </p>
          </section>

          <section>
            <h2>6. Conservación y seguridad</h2>
            <p className="mt-2">
              Conservamos los datos mientras sean necesarios para las finalidades descritas o mientras exista una relación comercial o una obligación legal.
              Aplicamos medidas técnicas y administrativas para proteger la información contra pérdida, acceso o uso no autorizado.
            </p>
          </section>

          <section>
            <h2>7. Vigencia</h2>
            <p className="mt-2">Esta política rige desde su publicación. Cualquier cambio sustancial se informará en esta página con una nueva versión.</p>
          </section>
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
