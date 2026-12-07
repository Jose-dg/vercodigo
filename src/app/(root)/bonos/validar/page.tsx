"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Loader2, Search, XCircle } from "lucide-react";
import { toast } from "sonner";

import { useAbility, useCurrentUser } from "@/components/auth/ability-context";
import { CodeField } from "@/components/gift-vouchers/code-field";
import { VoucherStatusBadge } from "@/components/gift-vouchers/status-badge";
import { StoreSelect } from "@/components/gift-vouchers/store-select";
import { useStores } from "@/components/gift-vouchers/use-stores";
import {
    MOVEMENT_LABEL,
    fetchJson,
    formatDay,
    formatMoment,
    formatMoney,
    newAttemptKey,
    type MovementView,
    type VoucherView,
} from "@/components/gift-vouchers/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Lookup = { voucher: VoucherView; redeemable: boolean; blockReason: string | null; movements: MovementView[] };
type Redeemed = { voucher: VoucherView; movement: MovementView; replayed: boolean };

export default function ValidateGiftVoucherPage() {
    const user = useCurrentUser();
    const ability = useAbility();
    const canRedeem = ability.can("redeem", "GiftVoucher");
    const needsStore = !user?.storeId;
    const stores = useStores(needsStore && canRedeem);

    const [code, setCode] = useState("");
    const [lookup, setLookup] = useState<Lookup | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [checking, setChecking] = useState(false);
    const [amount, setAmount] = useState("");
    const [reference, setReference] = useState("");
    const [storeId, setStoreId] = useState("");
    const [confirming, setConfirming] = useState(false);
    const [redeeming, setRedeeming] = useState(false);
    const [attemptKey, setAttemptKey] = useState(newAttemptKey);
    const [receipt, setReceipt] = useState<Redeemed | null>(null);

    const check = useCallback(async (value: string) => {
        if (value.trim().length < 12) {
            setError("El código tiene 12 caracteres (XXXX-XXXX-XXXX).");
            return;
        }
        setChecking(true);
        setError(null);
        setLookup(null);
        setReceipt(null);
        try {
            const result = await fetchJson<Lookup>("/api/gift-vouchers/lookup", { method: "POST", body: JSON.stringify({ code: value }) });
            setLookup(result);
            setAmount("");
            setReference("");
            setAttemptKey(newAttemptKey());
        } catch (err) {
            setError((err as Error).message);
        } finally {
            setChecking(false);
        }
    }, []);

    // Desde el lector de /activate o /scan: /bonos/validar#XXXX-XXXX-XXXX. El código
    // viaja en el fragmento y se borra de la barra de direcciones al leerlo.
    useEffect(() => {
        const fromHash = decodeURIComponent(window.location.hash.slice(1));
        if (!fromHash) return;
        window.history.replaceState(null, "", window.location.pathname);
        setCode(fromHash);
        void check(fromHash);
    }, [check]);

    // Pesos enteros: "30.000" y "30000" valen lo mismo.
    const amountValue = Number(amount.replace(/\D/g, ""));
    const balance = Number(lookup?.voucher.balance ?? 0);
    const amountError = amountValue > balance ? "El monto supera el saldo del bono." : null;
    const ready = Boolean(lookup?.redeemable) && amountValue > 0 && !amountError && (!needsStore || storeId);

    async function redeem() {
        if (!lookup || !ready) return;
        setRedeeming(true);
        try {
            const result = await fetchJson<Redeemed>("/api/gift-vouchers/redeem", {
                method: "POST",
                body: JSON.stringify({ code, amount: amountValue, reference, storeId: needsStore ? storeId : undefined, idempotencyKey: attemptKey }),
            });
            setReceipt(result);
            setLookup(null);
            setConfirming(false);
            toast.success("Bono redimido.");
        } catch (err) {
            setConfirming(false);
            toast.error((err as Error).message);
            // El saldo pudo cambiar: se vuelve a consultar con un intento nuevo.
            await check(code);
        } finally {
            setRedeeming(false);
        }
    }

    function next() {
        setCode("");
        setLookup(null);
        setReceipt(null);
        setError(null);
    }

    return (
        <main className="mx-auto w-full max-w-xl space-y-6 p-4 md:p-8">
            <div>
                <Link href="/bonos" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />Bonos</Link>
                <h1 className="mt-2 text-2xl font-semibold tracking-tight">Validar y redimir bono</h1>
                <p className="text-sm text-muted-foreground">Escanea el QR o escribe el código para ver si es válido y cuánto saldo tiene.</p>
            </div>

            {receipt ? (
                <Card>
                    <CardHeader className="items-center text-center">
                        <CheckCircle2 className="size-10 text-emerald-600" />
                        <CardTitle>{receipt.replayed ? "Esta redención ya estaba registrada" : "Redención registrada"}</CardTitle>
                        <CardDescription>Bono •••• {receipt.voucher.codeLast4}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                        <div className="flex justify-between"><span className="text-muted-foreground">Redimido</span><span className="font-medium tabular-nums">{formatMoney(receipt.movement.amount, receipt.voucher.currency)}</span></div>
                        <div className="flex justify-between"><span className="text-muted-foreground">Saldo restante</span><span className="font-semibold tabular-nums">{formatMoney(receipt.voucher.balance, receipt.voucher.currency)}</span></div>
                        {receipt.movement.reference ? <div className="flex justify-between"><span className="text-muted-foreground">Referencia</span><span>{receipt.movement.reference}</span></div> : null}
                        <div className="flex justify-between"><span className="text-muted-foreground">Fecha</span><span>{formatMoment(receipt.movement.createdAt)}</span></div>
                    </CardContent>
                    <CardFooter><Button className="w-full" onClick={next}>Validar otro bono</Button></CardFooter>
                </Card>
            ) : (
                <Card>
                    <CardContent className="space-y-3 pt-6">
                        <form
                            className="space-y-3"
                            onSubmit={(event) => {
                                event.preventDefault();
                                void check(code);
                            }}
                        >
                            <CodeField id="voucher-code" value={code} onChange={setCode} onScanned={(text) => void check(text)} disabled={checking} />
                            <Button type="submit" variant="secondary" className="w-full" disabled={checking}>
                                {checking ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}Consultar
                            </Button>
                        </form>
                        {error ? (
                            <p role="alert" className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                                <XCircle className="mt-0.5 size-4 shrink-0" />{error}
                            </p>
                        ) : null}
                    </CardContent>
                </Card>
            )}

            {lookup ? (
                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between gap-2">
                            <CardTitle className="font-mono">•••• {lookup.voucher.codeLast4}</CardTitle>
                            <VoucherStatusBadge voucher={lookup.voucher} />
                        </div>
                        <CardDescription>
                            {lookup.voucher.form === "PHYSICAL" ? "Tarjeta física" : "Código digital"}
                            {lookup.voucher.buyerName ? ` · ${lookup.voucher.buyerName}` : ""}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-sm text-muted-foreground">Saldo disponible</p>
                                <p className="text-3xl font-semibold tabular-nums">{formatMoney(lookup.voucher.balance, lookup.voucher.currency)}</p>
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">Vence</p>
                                <p className="text-lg font-medium">{lookup.voucher.status === "INACTIVE" ? "—" : formatDay(lookup.voucher.expiresAt)}</p>
                            </div>
                        </div>

                        {!lookup.redeemable ? (
                            <p role="alert" className="flex items-start gap-2 rounded-md border border-amber-600/30 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300">
                                <XCircle className="mt-0.5 size-4 shrink-0" />{lookup.blockReason}
                            </p>
                        ) : canRedeem ? (
                            <form
                                className="space-y-3 border-t pt-4"
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    if (ready) setConfirming(true);
                                }}
                            >
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <div className="space-y-2">
                                        <Label htmlFor="redeem-amount">Monto a redimir (COP)</Label>
                                        <div className="flex gap-2">
                                            <Input id="redeem-amount" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} aria-invalid={Boolean(amountError)} />
                                            <Button type="button" variant="outline" onClick={() => setAmount(String(Math.floor(balance)))}>Todo</Button>
                                        </div>
                                        {amountError ? <p className="text-sm text-destructive">{amountError}</p> : null}
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="redeem-reference">Factura o venta (opcional)</Label>
                                        <Input id="redeem-reference" value={reference} onChange={(e) => setReference(e.target.value)} />
                                    </div>
                                </div>
                                {needsStore ? <StoreSelect stores={stores} value={storeId} onChange={setStoreId} /> : null}
                                <Button type="submit" className="w-full" disabled={!ready}>
                                    Redimir{amountValue > 0 && !amountError ? ` ${formatMoney(amountValue, lookup.voucher.currency)}` : ""}
                                </Button>
                            </form>
                        ) : null}

                        {lookup.movements.length > 0 ? (
                            <div className="space-y-2 border-t pt-4">
                                <p className="text-sm font-medium">Últimos movimientos</p>
                                <ul className="space-y-1 text-sm">
                                    {lookup.movements.map((movement) => (
                                        <li key={movement.id} className="flex justify-between gap-2">
                                            <span className="text-muted-foreground">{MOVEMENT_LABEL[movement.type]} · {formatMoment(movement.createdAt)}{movement.store ? ` · ${movement.store.name}` : ""}</span>
                                            <span className="tabular-nums">{movement.type === "REDEMPTION" || movement.type === "CANCELLATION" ? "−" : "+"}{formatMoney(movement.amount, lookup.voucher.currency)}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ) : null}
                    </CardContent>
                </Card>
            ) : null}

            <Dialog open={confirming} onOpenChange={(open) => !redeeming && setConfirming(open)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>¿Redimir {formatMoney(amountValue, lookup?.voucher.currency)}?</DialogTitle>
                        <DialogDescription>
                            Del bono •••• {lookup?.voucher.codeLast4}. Le quedará un saldo de {formatMoney(balance - amountValue, lookup?.voucher.currency)}.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setConfirming(false)} disabled={redeeming}>Cancelar</Button>
                        <Button onClick={redeem} disabled={redeeming}>{redeeming ? <Loader2 className="size-4 animate-spin" /> : null}Confirmar</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </main>
    );
}
