import assert from "node:assert/strict";
import test from "node:test";

import {
    CODE_ALPHABET,
    balanceFromMovements,
    canRedeem,
    codeDigest,
    codeLast4,
    digestMatches,
    expiryFrom,
    formatCode,
    generateCode,
    isExpired,
    normalizeCode,
    publicBalanceUrl,
    toCents,
} from "../src/modules/gift-vouchers/domain.ts";

const SECRET = "test-secret";

test("el código tiene 12 caracteres del alfabeto Crockford y no se repite", () => {
    const codes = new Set();
    for (let i = 0; i < 2000; i += 1) {
        const code = generateCode();
        assert.equal(code.length, 12);
        for (const char of code) assert.ok(CODE_ALPHABET.includes(char));
        codes.add(code);
    }
    assert.equal(codes.size, 2000);
    assert.doesNotMatch(CODE_ALPHABET, /[ILOU]/);
});

test("normaliza lo que llega del teclado o del QR", () => {
    const code = "7K2M9QXA4B1Z";
    assert.equal(normalizeCode("7k2m-9qxa-4b1z"), code);
    assert.equal(normalizeCode(" 7K2M 9QXA 4B1Z "), code);
    assert.equal(normalizeCode("https://vercode.me/bono#7K2M-9QXA-4B1Z"), code);
    // O→0 e I/L→1: los errores típicos al dictar no rompen el código.
    assert.equal(normalizeCode("ABCD-EFGH-JKOI"), "ABCDEFGHJK01");
    assert.equal(normalizeCode("ABCD-EFGH-JKML"), "ABCDEFGHJKM1");
    assert.equal(normalizeCode("ABCD-EFGH-JKMU"), null, "U no está en el alfabeto");
    assert.equal(normalizeCode("ABC"), null);
    assert.equal(normalizeCode(""), null);
});

test("solo se guarda el HMAC: depende del secreto y no contiene el código", () => {
    const code = "7K2M9QXA4B1Z";
    const digest = codeDigest(code, SECRET);
    assert.match(digest, /^[0-9a-f]{64}$/);
    assert.ok(!digest.includes(code.toLowerCase()));
    assert.notEqual(digest, codeDigest(code, "otro-secreto"));
    assert.ok(digestMatches(code, digest, SECRET));
    assert.ok(!digestMatches("7K2M9QXA4B10", digest, SECRET));
    assert.throws(() => codeDigest(code, ""), /GIFT_VOUCHER_CODE_SECRET/);
    assert.equal(codeLast4(code), "4B1Z");
    assert.equal(formatCode(code), "7K2M-9QXA-4B1Z");
});

test("la URL del QR lleva el código en el fragmento", () => {
    assert.equal(publicBalanceUrl("https://vercode.me/", "7K2M9QXA4B1Z"), "https://vercode.me/bono#7K2M-9QXA-4B1Z");
});

test("vigencia: mismo día, meses después, al final del día; fin de mes no salta", () => {
    const start = new Date(2026, 11, 7, 10, 30);
    const end = expiryFrom(start, 12);
    assert.equal(end.getFullYear(), 2027);
    assert.equal(end.getMonth(), 11);
    assert.equal(end.getDate(), 7);
    assert.equal(end.getHours(), 23);
    const jan31 = expiryFrom(new Date(2027, 0, 31), 1);
    assert.equal(jan31.getMonth(), 1);
    assert.equal(jan31.getDate(), 28);
    assert.ok(!isExpired(end, start));
    assert.ok(isExpired(new Date(2026, 0, 1), start));
    assert.ok(!isExpired(null, start));
});

test("montos en centavos, sin más de dos decimales", () => {
    assert.equal(toCents(100000), 10000000);
    assert.equal(toCents("0.29"), 29);
    assert.equal(toCents("12.345"), null);
    assert.equal(toCents("abc"), null);
});

test("el saldo derivado de los movimientos cuadra", () => {
    const balance = balanceFromMovements([
        { type: "ACTIVATION", amountCents: 10000000 },
        { type: "REDEMPTION", amountCents: 3000000 },
        { type: "REDEMPTION", amountCents: 7000000 },
        { type: "REVERSAL", amountCents: 7000000 },
        { type: "CANCELLATION", amountCents: 7000000 },
    ]);
    assert.equal(balance, 0);
});

test("reglas para redimir", () => {
    const now = new Date(2026, 11, 7);
    const active = { status: "ACTIVE", balanceCents: 5000, expiresAt: new Date(2027, 0, 1) };
    assert.deepEqual(canRedeem(active, 5000, now), { ok: true });
    assert.deepEqual(canRedeem(active, 5001, now), { ok: false, code: "INSUFFICIENT_BALANCE" });
    assert.deepEqual(canRedeem(active, 0, now), { ok: false, code: "INVALID_AMOUNT" });
    assert.deepEqual(canRedeem({ ...active, expiresAt: new Date(2026, 0, 1) }, 100, now), { ok: false, code: "EXPIRED" });
    assert.deepEqual(canRedeem({ ...active, status: "FROZEN" }, 100, now), { ok: false, code: "FROZEN" });
    assert.deepEqual(canRedeem({ ...active, status: "INACTIVE" }, 100, now), { ok: false, code: "NOT_ACTIVE" });
    assert.deepEqual(canRedeem({ ...active, status: "CANCELLED" }, 100, now), { ok: false, code: "CANCELLED" });
});

test("los lectores de tarjetas reconocen el QR de un bono", async () => {
    const { giftVoucherCodeFromScan } = await import("../src/components/gift-vouchers/format.ts");
    assert.equal(giftVoucherCodeFromScan("https://vercode.me/bono#7K2M-9QXA-4B1Z"), "7K2M-9QXA-4B1Z");
    assert.equal(giftVoucherCodeFromScan("https://www.vercode.me/bono/#7K2M-9QXA-4B1Z"), "7K2M-9QXA-4B1Z");
    // Una tarjeta QR de terceros sigue su flujo de activación.
    assert.equal(giftVoucherCodeFromScan("https://vercode.me/scan/2f1c9a4e-1111-4b2c-9d7e-123456789abc"), null);
    assert.equal(giftVoucherCodeFromScan("2f1c9a4e-1111-4b2c-9d7e-123456789abc"), null);
    assert.equal(giftVoucherCodeFromScan("https://vercode.me/bono"), null);
});
