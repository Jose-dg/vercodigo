"use client";

import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { useAbility } from "@/components/auth/ability-context";
import { VoucherStatusBadge } from "@/components/gift-vouchers/status-badge";
import {
    MOVEMENT_LABEL,
    PAYMENT_METHODS,
    fetchJson,
    formatDay,
    formatMoment,
    formatMoney,
    type MovementView,
    type VoucherView,
} from "@/components/gift-vouchers/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Detail = { voucher: VoucherView; movements: MovementView[] };
type PendingAction =
    | { kind: "reverse"; movement: MovementView }
    | { kind: "status"; action: "freeze" | "unfreeze" | "cancel" };

const ACTION_COPY = {
    freeze: { title: "Congelar bono", description: "Nadie podrá redimirlo hasta que lo descongeles. Úsalo si el cliente reporta pérdida o robo.", button: "Congelar" },
    unfreeze: { title: "Descongelar bono", description: "El bono vuelve a poder redimirse con su saldo actual.", button: "Descongelar" },
    cancel: { title: "Anular bono", description: "El saldo restante sale del bono y ya no se podrá usar. No se puede deshacer.", button: "Anular" },
};

export default function GiftVoucherDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const ability = useAbility();
    const canManage = ability.can("update", "GiftVoucher");
    const [detail, setDetail] = useState<Detail | null>(null);
    const [loading, setLoading] = useState(true);
    const [pending, setPending] = useState<PendingAction | null>(null);
    const [reason, setReason] = useState("");
    const [saving, setSaving] = useState(false);

    const load = useCallback(async () => {
        try {
            setDetail(await fetchJson<Detail>(`/api/gift-vouchers/${id}`));
        } catch (error) {
            toast.error((error as Error).message);
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        void load();
    }, [load]);

    async function confirm() {
        if (!pending || reason.trim().length < 3) return;
        setSaving(true);
        try {
            if (pending.kind === "reverse") {
                await fetchJson(`/api/gift-vouchers/movements/${pending.movement.id}/reverse`, { method: "POST", body: JSON.stringify({ reason }) });
                toast.success("Redención reversada: el saldo volvió al bono.");
            } else {
                await fetchJson(`/api/gift-vouchers/${id}/status`, { method: "POST", body: JSON.stringify({ action: pending.action, reason }) });
                toast.success("Bono actualizado.");
            }
            setPending(null);
            setReason("");
            await load();
        } catch (error) {
            toast.error((error as Error).message);
        } finally {
            setSaving(false);
        }
    }

    if (loading) return <div className="flex justify-center p-16"><Loader2 className="size-5 animate-spin text-muted-foreground" /></div>;
    if (!detail) return <main className="p-8 text-sm text-muted-foreground">No encontramos este bono.</main>;

    const { voucher, movements } = detail;
    const payment = PAYMENT_METHODS.find((method) => method.value === voucher.paymentMethod)?.label ?? voucher.paymentMethod;
    const dialogCopy = pending?.kind === "status"
        ? ACTION_COPY[pending.action]
        : { title: "Reversar redención", description: pending?.kind === "reverse" ? `Se devuelven ${formatMoney(pending.movement.amount, voucher.currency)} al bono. Úsalo si la venta se anuló o fue un error.` : "", button: "Reversar" };

    return (
        <main className="mx-auto w-full max-w-4xl space-y-6 p-4 md:p-8">
            <div>
                <Link href="/bonos" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />Bonos</Link>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                    <h1 className="font-mono text-2xl font-semibold tracking-tight">•••• {voucher.codeLast4}</h1>
                    <VoucherStatusBadge voucher={voucher} />
                </div>
                {voucher.statusReason ? <p className="mt-1 text-sm text-muted-foreground">Motivo: {voucher.statusReason}</p> : null}
            </div>

            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader className="pb-2"><CardDescription>Saldo</CardDescription><CardTitle className="text-3xl tabular-nums">{formatMoney(voucher.balance, voucher.currency)}</CardTitle></CardHeader>
                    <CardContent className="text-sm text-muted-foreground">de {voucher.initialAmount ? formatMoney(voucher.initialAmount, voucher.currency) : "—"}</CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2"><CardDescription>Vence</CardDescription><CardTitle className="text-xl">{voucher.status === "INACTIVE" ? "Sin vender" : formatDay(voucher.expiresAt)}</CardTitle></CardHeader>
                    <CardContent className="text-sm text-muted-foreground">{voucher.form === "PHYSICAL" ? "Tarjeta física" : "Código digital"}{voucher.issuingStore ? ` · ${voucher.issuingStore.name}` : ""}</CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2"><CardDescription>Cliente</CardDescription><CardTitle className="truncate text-xl">{voucher.buyerName ?? "Sin nombre"}</CardTitle></CardHeader>
                    <CardContent className="space-y-0.5 text-sm text-muted-foreground">
                        {voucher.buyerPhone ? <p>{voucher.buyerPhone}</p> : null}
                        {voucher.buyerEmail ? <p className="truncate">{voucher.buyerEmail}</p> : null}
                        {payment ? <p>Pagó con {payment.toLowerCase()}{voucher.paymentReference ? ` · ${voucher.paymentReference}` : ""}</p> : null}
                    </CardContent>
                </Card>
            </div>

            {canManage && voucher.status !== "CANCELLED" ? (
                <div className="flex flex-wrap gap-2">
                    {voucher.status === "ACTIVE" ? <Button variant="outline" onClick={() => setPending({ kind: "status", action: "freeze" })}>Congelar</Button> : null}
                    {voucher.status === "FROZEN" ? <Button variant="outline" onClick={() => setPending({ kind: "status", action: "unfreeze" })}>Descongelar</Button> : null}
                    <Button variant="outline" className="text-destructive" onClick={() => setPending({ kind: "status", action: "cancel" })}>Anular</Button>
                </div>
            ) : null}

            <Card>
                <CardHeader><CardTitle className="text-lg">Movimientos</CardTitle></CardHeader>
                <CardContent className="overflow-x-auto">
                    {movements.length === 0 ? (
                        <p className="py-6 text-center text-sm text-muted-foreground">Sin movimientos: la tarjeta aún no se vende.</p>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Fecha</TableHead>
                                    <TableHead>Movimiento</TableHead>
                                    <TableHead className="text-right">Monto</TableHead>
                                    <TableHead className="text-right">Saldo</TableHead>
                                    <TableHead>Sede · usuario</TableHead>
                                    <TableHead>Referencia</TableHead>
                                    {canManage ? <TableHead /> : null}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {movements.map((movement) => {
                                    const outflow = movement.type === "REDEMPTION" || movement.type === "CANCELLATION";
                                    return (
                                        <TableRow key={movement.id}>
                                            <TableCell className="whitespace-nowrap">{formatMoment(movement.createdAt)}</TableCell>
                                            <TableCell>{MOVEMENT_LABEL[movement.type]}{movement.reversed ? <span className="ml-1 text-xs text-muted-foreground">(reversada)</span> : null}</TableCell>
                                            <TableCell className="text-right tabular-nums">{outflow ? "−" : "+"}{formatMoney(movement.amount, voucher.currency)}</TableCell>
                                            <TableCell className="text-right tabular-nums">{formatMoney(movement.balanceAfter, voucher.currency)}</TableCell>
                                            <TableCell className="whitespace-nowrap text-sm text-muted-foreground">{movement.store?.name ?? "—"} · {movement.user.name}</TableCell>
                                            <TableCell className="max-w-56 text-sm">{movement.reference ?? movement.note ?? "—"}</TableCell>
                                            {canManage ? (
                                                <TableCell className="text-right">
                                                    {movement.type === "REDEMPTION" && !movement.reversed && voucher.status !== "CANCELLED" ? (
                                                        <Button size="sm" variant="ghost" onClick={() => setPending({ kind: "reverse", movement })}>Reversar</Button>
                                                    ) : null}
                                                </TableCell>
                                            ) : null}
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>

            <Dialog open={pending != null} onOpenChange={(open) => { if (!open && !saving) { setPending(null); setReason(""); } }}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{dialogCopy.title}</DialogTitle>
                        <DialogDescription>{dialogCopy.description}</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-2">
                        <Label htmlFor="reason">Motivo</Label>
                        <Input id="reason" value={reason} onChange={(e) => setReason(e.target.value)} autoFocus />
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => { setPending(null); setReason(""); }} disabled={saving}>Cancelar</Button>
                        <Button onClick={confirm} disabled={saving || reason.trim().length < 3} variant={pending?.kind === "status" && pending.action === "cancel" ? "destructive" : "default"}>
                            {saving ? <Loader2 className="size-4 animate-spin" /> : null}{dialogCopy.button}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </main>
    );
}
