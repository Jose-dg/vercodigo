import type { Metadata } from "next";

import { BrandFooter } from "@/components/brand/brand-footer";
import { BrandHeader } from "@/components/brand/brand-header";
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
    <>
      <BrandHeader />
      <main className="mx-auto w-full max-w-3xl px-vc-4 py-vc-12 text-vc-ink md:px-vc-6">
        <h1 className="vc-h1">Política de tratamiento de datos personales</h1>
        <p className="vc-small mt-vc-2 text-vc-ink-muted">Versión {PRIVACY_POLICY_VERSION}</p>

        <div className="vc-body mt-vc-6 space-y-vc-6 text-vc-ink-muted [&_a]:text-vc-brand [&_ul]:list-disc [&_ul]:space-y-vc-2 [&_ul]:pl-vc-6">
          <section>
            <h2 className="vc-h2 text-vc-ink">1. Responsable del tratamiento</h2>
            <p className="mt-vc-2">
              {controller}{taxId ? `, NIT ${taxId}` : ""}{address ? `, con domicilio en ${address}` : ""}, en adelante
              &quot;Vercode&quot;, es responsable del tratamiento de los datos personales recolectados a través de vercode.me y de sus canales comerciales.
              {email ? <> Contacto: <a className="vc-focus underline" href={`mailto:${email}`}>{email}</a>.</> : null}
            </p>
          </section>

          <section>
            <h2 className="vc-h2 text-vc-ink">2. Datos que recolectamos</h2>
            <ul className="mt-vc-2">
              <li>Datos de contacto comercial: nombre, cargo, correo corporativo, número de WhatsApp, empresa y ciudad.</li>
              <li>Información del negocio que usted comparte en los formularios (tipo de negocio, número aproximado de empleados o destinatarios, mensaje).</li>
              <li>Si usted nos escribe desde un botón de WhatsApp del sitio: un código corto de referencia que va en el mensaje, la fecha del clic y la campaña de origen, para relacionar la conversación con la campaña.</li>
              <li>Si usted agenda una reunión: los datos que ingresa en la agenda (nombre, correo y fecha elegida). La agenda la presta Cal.com como encargado del tratamiento.</li>
              <li>Datos de navegación y campaña, solo si usted los acepta en el banner de cookies: página de llegada, origen de la visita, parámetros de campaña e identificadores de clic de plataformas publicitarias.</li>
            </ul>
            <p className="mt-vc-2">Vercode no solicita datos sensibles ni datos de niñas, niños o adolescentes en sus formularios comerciales.</p>
          </section>

          <section>
            <h2 className="vc-h2 text-vc-ink">3. Finalidades</h2>
            <ul className="mt-vc-2">
              <li>Responder su solicitud, contactarle por correo, teléfono o WhatsApp y evaluar la apertura de una cuenta comercial.</li>
              <li>Prestar los servicios contratados y gestionar la relación comercial.</li>
              <li>Medir la efectividad de nuestras campañas publicitarias. Para ello podemos compartir con plataformas como Meta (Facebook e Instagram), Google y LinkedIn identificadores de campaña y su correo y teléfono cifrados con un algoritmo irreversible (hash SHA-256). Esto solo ocurre si usted acepta las cookies de marketing.</li>
              <li>Cumplir obligaciones legales y atender requerimientos de autoridades.</li>
            </ul>
          </section>

          <section>
            <h2 className="vc-h2 text-vc-ink">4. Derechos del titular</h2>
            <p className="mt-vc-2">Como titular de los datos usted puede:</p>
            <ul className="mt-vc-2">
              <li>Conocer, actualizar y rectificar sus datos.</li>
              <li>Solicitar prueba de la autorización otorgada.</li>
              <li>Ser informado sobre el uso que se ha dado a sus datos.</li>
              <li>Revocar la autorización o solicitar la supresión de sus datos cuando no exista un deber legal o contractual de conservarlos.</li>
              <li>Presentar quejas ante la Superintendencia de Industria y Comercio.</li>
              <li>Acceder gratuitamente a sus datos.</li>
            </ul>
          </section>

          <section>
            <h2 className="vc-h2 text-vc-ink">5. Consultas y reclamos</h2>
            <p className="mt-vc-2">
              Puede ejercer sus derechos escribiendo a {email ? <a className="vc-focus underline" href={`mailto:${email}`}>{email}</a> : "nuestro correo de contacto"}.
              Las consultas se responden en un máximo de diez (10) días hábiles y los reclamos en un máximo de quince (15) días hábiles, según la Ley 1581 de 2012.
              Puede retirar en cualquier momento el consentimiento de cookies desde el enlace &quot;Preferencias de cookies&quot; al pie de la página.
            </p>
          </section>

          <section>
            <h2 className="vc-h2 text-vc-ink">6. Conservación y seguridad</h2>
            <p className="mt-vc-2">
              Conservamos los datos mientras sean necesarios para las finalidades descritas o mientras exista una relación comercial o una obligación legal.
              Aplicamos medidas técnicas y administrativas para proteger la información contra pérdida, acceso o uso no autorizado.
            </p>
          </section>

          <section>
            <h2 className="vc-h2 text-vc-ink">7. Vigencia</h2>
            <p className="mt-vc-2">Esta política rige desde su publicación. Cualquier cambio sustancial se informará en esta página con una nueva versión.</p>
          </section>
        </div>
      </main>
      <BrandFooter />
    </>
  );
}
