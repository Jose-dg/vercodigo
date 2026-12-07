# Bonos propios de la tienda

Una tienda cliente de Vercode vende **su propio bono de regalo** a su cliente final y lo redime después en cualquiera de sus sedes, en una o varias compras. El bono es deuda de la tienda con su cliente:

- No es un producto del catálogo.
- No compra un código a Diem.
- No toca la billetera de Vercode.

Las tarjetas QR de terceros (PSN, Netflix…) siguen su propio flujo en `/activate`.

## Formatos

| Formato | Cómo nace | Cómo se entrega |
|---|---|---|
| Código digital | `Bonos → Vender → Código digital` lo emite ya activo | El cajero lo copia o lo envía por WhatsApp. **Solo se muestra una vez.** |
| Tarjeta física | La plataforma crea un lote en `/bonos/lotes` (sin saldo) y se imprime | Al venderla, `Bonos → Vender → Tarjeta física` le asigna el monto |

- El código es `XXXX-XXXX-XXXX` en base32 Crockford (unos 60 bits).
- Al normalizarlo se ignoran guiones y mayúsculas, y O se lee como 0 e I/L como 1.
- En la base solo se guarda `HMAC-SHA256(GIFT_VOUCHER_CODE_SECRET, código)` y los últimos 4 caracteres.
- El QR de la tarjeta codifica `https://vercode.me/bono#CÓDIGO`. Al ir en el fragmento, el código no llega al servidor ni a los logs.

## Validar y redimir

`/bonos/validar` sirve para escanear o escribir el código y ver el estado, el saldo y el vencimiento. Desde ahí se redime el monto, con la factura como referencia opcional. Los lectores de `/activate` y `/scan` reconocen el QR de un bono y llevan al cajero a esta pantalla.

Reglas, en `src/modules/gift-vouchers/service.ts`:

- **Saldo parcial.** Cada redención crea un movimiento append-only con `balanceAfter`.
- **Concurrencia.**
  - El saldo en caché cambia con `updateMany where { id, version }`.
  - Dos cajeros que redimen a la vez el mismo saldo no lo gastan dos veces: el segundo recibe "el saldo cambió".
- **Idempotencia.**
  - Cada intento lleva una llave única que se inserta antes del CAS.
  - Un doble clic o un reintento devuelve la misma redención.
- **Aislamiento.** Un bono de otra empresa responde "no encontrado", sin revelar que existe.
- **Sede.**
  - OPERATOR y ADMIN redimen desde su sede.
  - OWNER y GENERAL_ADMIN eligen la sede.

## Administración (OWNER y GENERAL_ADMIN)

En `/bonos/[id]`:

- **Reversar una redención.** Úsalo para una venta anulada o un error del cajero. Se puede reversar una sola vez (`reversesId` es único).
- **Congelar o descongelar el bono.** Úsalo cuando el cliente reporta pérdida o robo.
- **Anular el bono.** El saldo restante sale con un movimiento de anulación.

La vigencia por defecto vive en `Company.giftVoucherValidityMonths` (12 meses) y se edita en `/bonos`.

**Pendiente legal:** confirmar la vigencia mínima que exige la SIC para bonos de regalo antes de lanzar.

## Cliente final

`/bono` es una página pública que muestra el saldo, el vencimiento y el nombre de la tienda:

- Tiene la misma CSP y `no-referrer` que `/scan`, y no carga medición.
- Límite de 10 consultas por minuto por IP.
- La validación del cajero tiene un límite de 30 consultas por minuto por usuario.

## Permisos (`src/lib/auth/abilities.ts`)

| Rol | GiftVoucher |
|---|---|
| OWNER, GENERAL_ADMIN | read, create, activate, redeem, update (reversar, congelar, anular, vigencia) |
| ADMIN, OPERATOR | read, create, activate, redeem |
| SUPER_ADMIN, SYSTEM_ADMIN | lectura, más crear lotes de tarjetas (`GiftVoucherBatch`) |

## Configuración

- Secreto `GIFT_VOUCHER_CODE_SECRET` en Vercel. Se genera con `openssl rand -base64 48`.
  - Sin él, el módulo responde 503.
  - **Cambiarlo invalida todos los códigos emitidos.**
- Migración `20261207120000_gift_vouchers`. Es aditiva: tablas nuevas y una columna con valor por defecto en `Company`.

## Pruebas

- `npm run test:gift-vouchers`: código, normalización, HMAC, vigencia, saldo y lector de QR.
- `TEST_DATABASE_URL=… npm run test:gift-vouchers-integration`: flujo completo, concurrencia, idempotencia, estados, sedes y tarjeta física.
- `tests/tracking-privacy.test.mjs`: `/bono` no carga medición y tiene la CSP de `/scan`.

## Siguiente fase

Pagar con bono dentro del POS (`/sales/new`):

- `CustomerSale` hoy tiene un solo `paymentMethod`. Un pago mixto (bono más efectivo) necesita líneas de pago.
- Anular la venta debe reversar la redención.
