# Fase: recargas manuales Bre-B a producción (nov 2026)

Mientras no haya proveedor con QR dinámico, las recargas de saldo se cobran a mano:
1. El cliente ve el QR fijo o la llave Bre-B, el monto y la referencia `VC-…` que debe escribir.
2. Transfiere y reporta la referencia bancaria con su comprobante.
3. Finanzas revisa el banco y aprueba o anula en diem-app.
4. diem-sas acredita la recarga en la wallet.

Ese flujo ya estaba construido (ver `diem/docs/billetera/DESPLIEGUE_RECARGAS.md`). Esta fase cierra los tres huecos que aparecieron al revisarlo.

| Repo | Rama | Commit |
|---|---|---|
| DevDiem | `feat/recargas-manuales` (desde `origin/feat/asgi-realtime-migration`) | 01099970 |
| diem-app | `feat/recargas-monto-recibido` (desde `origin/main`) | 7610554 |
| diem-sas | `feat/recargas-manuales` (desde `origin/main`) | este commit (ver `git log`) |

Ninguna tiene push. El WIP de José en DevDiem quedó en `wip/compra-manual-2026-11-15` (8f59824c). Para restaurarlo: `git switch feat/compra-manual && git checkout wip/compra-manual-2026-11-15 -- . && git reset`.

## Qué se hizo

### 1. Confirmar con el monto que llegó al banco
- **DevDiem**:
  - `confirm_customer_payment(received_amount=…)`. Si el monto recibido difiere del reportado, `gross_amount` pasa a ser lo recibido y el reporte queda en el nuevo `CustomerPayment.reported_amount` (migración `payments.0021`, aditiva; era 0018 y se renumeró al llevar la rama sobre asgi el 10-dic). El saldo ya se calculaba con `gross_amount`.
  - El payload de partner agrega `credited_amount` y `reported_amount`.
- **diem-app**: el diálogo "Confirmar recarga" tiene un campo "Monto que llegó al banco", precargado con el reportado. Si cambia, avisa "Se acreditará X en lugar de Y" y solo entonces envía `received_amount`.
- **diem-sas**:
  - acredita `credited_amount`; si DevDiem no lo envía, usa `amount`;
  - el historial del cliente muestra "Reportaste X · llegó y se acreditó Y".

### 2. Una transferencia nunca se abona dos veces
- **Causa**: el abono Bre-B guardaba la referencia corta de la recarga y el índice único solo cubría `MANUAL`. La misma transferencia podía abonarse por diem-app y otra vez a mano en /wallets.
- **DevDiem**: el payload de partner incluye `bank_reference`.
- **diem-sas**:
  - el abono Bre-B guarda la referencia bancaria, normalizada igual que las manuales;
  - migración `20261115120000_bank_reference_unique_across_topups`: el índice único pasa a cubrir `MANUAL` y `BRE_B`, con chequeo previo de duplicados.
  - Si ya se abonó a mano:
    - `TopUpAlreadyCreditedError`: no se abona ni se acusa;
    - el webhook responde **409** `ALREADY_CREDITED_MANUALLY` (no se reintenta) y el resumen de wallet sigue cargando;
    - la recarga queda visible como "Sin registrar" para que una persona la resuelva.
  - Registrar a mano una transferencia ya abonada por Bre-B se rechaza ("Esta transferencia ya fue abonada a la wallet").

### 3. Ver lo que falta por aprobar
- **DevDiem**: `GET stored-value/partner/topups/pending/`.
  - Lista las recargas reportadas sin aprobar y las aprobadas que diem-sas no registró.
  - Cubre todas las cuentas con grant, y cada una trae `review_url` a la consola (sale de `STAFF_CONSOLE_URL`, sin variables nuevas en diem-sas).
- **diem-sas**: tarjeta "Recargas por aprobar" en `/wallets`, solo para plataforma.
  - Muestra empresa, monto, referencia bancaria, comprobantes, hace cuánto se reportó y estado, con el botón "Revisar" que abre la consola.
  - Se actualiza cada minuto.
  - Si hay recargas "sin registrar", muestra un aviso ámbar.
  - Es solo lectura: se aprueba en diem-app.

## Verificación
- **DevDiem**: `apps.payments` completo, 156 tests OK. Los tests nuevos cubren:
  - monto menor e igual;
  - monto 0, que se rechaza;
  - los campos del payload;
  - pendientes solo de cuentas con grant y con scope;
  - el paso de "por aprobar" a "acreditada sin registrar" y después vacío tras el acuse.

  `makemigrations --check` no detecta cambios.
- **diem-sas**:
  - `tsc` limpio;
  - unitarias de wallet y recargas en verde (monto acreditado, referencia normalizada);
  - integración 74/74, con 3 casos nuevos: abono con monto real y referencia bancaria, Bre-B y luego manual (rechazo), manual y luego Bre-B (conflicto sin abono ni acuse);
  - migración ensayada en la copia local `diemsas_clerk_e2e`: sin duplicados.
- **diem-app**: `tsc` y eslint limpios, vitest 212/212.
- **Pendiente**: canario en navegador.

## Salida a producción (orden)
1. **Verificación de solo lectura en prod (José)**: en DevDiem, ¿existen el `PaymentMethod` `manual_breb`, el canal `vercode-b2b` en "Ver código", la `StoredValuePolicy` y el corte de Vercode? (El 12-oct no existían.)
2. **DevDiem**: merge de `feat/recargas-manuales` a la rama de prod; Render corre `migrate`. Si faltan, las variables `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `STAFF_CONSOLE_URL` y `CLOUDINARY_URL`, después `telegram_set_webhook`, y el cron `stored_value_topup_sweep` cada 1–2 minutos.
3. **Datos**: el corte de "Ver código" si falta, y `configure_vercode_breb --expected-database <db> --display-key <llave> [--qr-payload <EMV del QR fijo>]`, primero en modo prueba y luego `--apply`. Dar `payments_confirm` a finanzas y que vinculen su Telegram.
4. **diem-app**: merge a `main` (despliega desde `origin/main`).
5. **diem-sas**:
   - cargar en Vercel las variables de la tabla del checklist, sobre todo `DIEM_STORE_ID` = "Ver código" y `DIEM_TOPUP_PAYMENT_METHOD_ID`;
   - desplegar (la migración corre en la build);
   - `WALLET_TOPUPS_ENABLED='true'`.
6. **Canario**: una recarga pequeña de punta a punta.
   - reporte con comprobante → Telegram → aparece en `/wallets` → confirmar con un monto distinto → acreditado con ese monto;
   - intentar registrarla a mano en /wallets: debe rechazarse.

## Pendiente / a decidir
- **Orden de integración en diem-sas**: `main` local tiene la marca blanca (38cf6ab) y `feat/saldo-disponible` (855d5d1) va encima. Esta rama sale de `origin/main`. Las tres se integran sin conflictos de archivos esperables, salvo `package.json` y la carpeta de migraciones, que son aditivas.
- **Prepago**: una recarga en verificación no cuenta como disponible. Conviene definir un horario de revisión.
- **Comprobantes**: falta probar Cloudinary real con JPG, HEIC y PDF.
