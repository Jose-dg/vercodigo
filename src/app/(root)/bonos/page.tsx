"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Gift, Loader2, Printer, ScanLine } from "lucide-react";
import { toast } from "sonner";

import { useAbility, useCurrentUser } from "@/components/auth/ability-context";
import { VoucherStatusBadge } from "@/components/gift-vouchers/status-badge";
import { fetchJson, formatDay, formatMoney, type VoucherView } from "@/components/gift-vouchers/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { isPlatformRole } from "@/lib/auth/abilities";

type ListResponse = { vouchers: VoucherView[]; outstanding: { balance: string; count: number }; validityMonths: number };

const FILTERS = [
    { value: "ALL", label: "Todos" },
    { value: "ACTIVE", label: "Activos" },
    { value: "EXPIRING", label: "Vencen en 30 días" },
    { value: "EXPIRED", label: "Vencidos" },
    { value: "INACTIVE", label: "Tarjetas sin vender" },
    { value: "FROZEN", label: "Congelados" },
    { value: "CANCELLED", label: "Anulados" },
];

export default function GiftVouchersPage() {
    const user = useCurrentUser();
    const ability = useAbility();
    const isPlatform = user?.role != null && isPlatformRole(user.role);
    const canSell = ability.can("create", "GiftVoucher");
    const canManage = !isPlatform && ability.can("update", "GiftVoucher");

    const [status, setStatus] = useState("ALL");
    const [last4, setLast4] = useState("");
    const [data, setData] = useState<ListResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [months, setMonths] = useState("");
    const [savingMonths, setSavingMonths] = useState(false);

    const load = useCallback(async () => {
        if (isPlatform) return setLoading(false);
        setLoading(true);
        const params = new URLSearchParams();
        if (status !== "ALL") params.set("status", status);
        if (last4.trim().length === 4) params.set("last4", last4.trim());
        try {
            const result = await fetchJson<ListResponse>(`/api/gift-vouchers?${params}`);
            setData(result);
            setMonths(String(result.validityMonths));
        } catch (error) {
            toast.error((error as Error).message);
        } finally {
            setLoading(false);
        }
    }, [isPlatform, status, last4]);

    useEffect(() => {
        void load();
    }, [load]);

    async function saveMonths() {
        setSavingMonths(true);
        try {
            await fetchJson("/api/gift-vouchers/settings", { method: "PATCH", body: JSON.stringify({ validityMonths: Number(months) }) });
            toast.success("Vigencia actualizada para los próximos bonos.");
        } catch (error) {
            toast.error((error as Error).message);
        } finally {
            setSavingMonths(false);
        }
    }

    if (isPlatform) {
        return (
            <main className="mx-auto w-full max-w-3xl space-y-6 p-4 md:p-8">
                <h1 className="text-2xl font-semibold tracking-tight">Bonos</h1>
                <Card>
                    <CardHeader>
                        <CardTitle>Tarjetas físicas para imprimir</CardTitle>
                        <CardDescription>
                            Cada tienda vende y redime sus propios bonos. Desde la plataforma solo se crean los lotes de tarjetas que se imprimen.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button asChild><Link href="/bonos/lotes"><Printer className="size-4" />Crear lote de tarjetas</Link></Button>
                    </CardContent>
                </Card>
            </main>
        );
    }

    return (
        <main className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Bonos</h1>
                    <p className="text-sm text-muted-foreground">Bonos de regalo de tu tienda: véndelos, valídalos y redímelos en cualquiera de tus sedes.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Button asChild variant="outline"><Link href="/bonos/validar"><ScanLine className="size-4" />Validar y redimir</Link></Button>
                    {canSell ? <Button asChild><Link href="/bonos/vender"><Gift className="size-4" />Vender bono</Link></Button> : null}
                </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
                <Card className="md:col-span-2">
                    <CardHeader className="pb-2">
                        <CardDescription>Saldo pendiente en bonos vigentes</CardDescription>
                        <CardTitle className="text-3xl tabular-nums">{data ? formatMoney(data.outstanding.balance) : "—"}</CardTitle>
                    </CardHeader>
                    <CardContent className="text-sm text-muted-foreground">
                        {data ? `${data.outstanding.count} bonos activos. Es lo que tu tienda debe a sus clientes en bonos sin usar.` : null}
                    </CardContent>
                </Card>
                {canManage ? (
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>Vigencia de los bonos nuevos</CardDescription>
                        </CardHeader>
                        <CardContent className="flex items-end gap-2">
                            <div className="space-y-1">
                                <Label htmlFor="validity" className="sr-only">Meses</Label>
                                <Input id="validity" type="number" min={1} max={60} value={months} onChange={(e) => setMonths(e.target.value)} className="w-24" />
                            </div>
                            <span className="pb-2 text-sm text-muted-foreground">meses</span>
                            <Button variant="outline" onClick={saveMonths} disabled={savingMonths || !months}>Guardar</Button>
                        </CardContent>
                    </Card>
                ) : null}
            </div>

            <Card>
                <CardHeader className="flex flex-row flex-wrap items-end gap-4 space-y-0">
                    <div className="space-y-1">
                        <Label>Estado</Label>
                        <Select value={status} onValueChange={setStatus}>
                            <SelectTrigger className="w-52"><SelectValue /></SelectTrigger>
                            <SelectContent>{FILTERS.map((f) => <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>)}</SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1">
                        <Label htmlFor="last4">Últimos 4 del código</Label>
                        <Input id="last4" value={last4} maxLength={4} onChange={(e) => setLast4(e.target.value.toUpperCase())} className="w-28 font-mono" />
                    </div>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="flex justify-center py-10"><Loader2 className="size-5 animate-spin text-muted-foreground" /></div>
                    ) : data && data.vouchers.length > 0 ? (
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Código</TableHead>
                                        <TableHead>Estado</TableHead>
                                        <TableHead className="text-right">Saldo</TableHead>
                                        <TableHead className="text-right">Valor inicial</TableHead>
                                        <TableHead>Vence</TableHead>
                                        <TableHead>Cliente</TableHead>
                                        <TableHead>Sede</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {data.vouchers.map((voucher) => (
                                        <TableRow key={voucher.id}>
                                            <TableCell>
                                                <Link href={`/bonos/${voucher.id}`} className="font-mono underline-offset-4 hover:underline">•••• {voucher.codeLast4}</Link>
                                                <span className="ml-2 text-xs text-muted-foreground">{voucher.form === "PHYSICAL" ? "Tarjeta" : "Digital"}</span>
                                            </TableCell>
                                            <TableCell><VoucherStatusBadge voucher={voucher} /></TableCell>
                                            <TableCell className="text-right tabular-nums">{formatMoney(voucher.balance, voucher.currency)}</TableCell>
                                            <TableCell className="text-right tabular-nums text-muted-foreground">{voucher.initialAmount ? formatMoney(voucher.initialAmount, voucher.currency) : "—"}</TableCell>
                                            <TableCell>{voucher.status === "INACTIVE" ? "—" : formatDay(voucher.expiresAt)}</TableCell>
                                            <TableCell className="max-w-48 truncate">{voucher.buyerName ?? "—"}</TableCell>
                                            <TableCell>{voucher.issuingStore?.name ?? "—"}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    ) : (
                        <p className="py-10 text-center text-sm text-muted-foreground">No hay bonos con este filtro.</p>
                    )}
                </CardContent>
            </Card>
        </main>
    );
}
