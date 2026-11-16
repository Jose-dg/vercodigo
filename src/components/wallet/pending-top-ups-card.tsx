"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, ExternalLink, Paperclip, RefreshCw } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { formatMoney } from "@/lib/wallet/balance";

type PendingTopUp = {
    topUpId: string;
    reference: string;
    companyName: string;
    state: string;
    needsAttention: boolean;
    amount: number;
    creditedAmount: number | null;
    currency: string;
    bankReference: string | null;
    reportedAt: string | null;
    evidenceCount: number;
    reviewUrl: string;
};

const REFRESH_MS = 60_000;

/** "hace 5 min", "hace 2 h", "hace 3 días": how long it has been waiting. */
function waitingFor(iso: string | null, now: number): string {
    if (!iso) return "—";
    const minutes = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60_000));
    if (minutes < 1) return "recién";
    if (minutes < 60) return `hace ${minutes} min`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `hace ${hours} h`;
    const days = Math.floor(hours / 24);
    return `hace ${days} día${days === 1 ? "" : "s"}`;
}

/**
 * Platform view of the top-ups that still need someone. Read-only: approval
 * happens in the staff console (finance with payments_confirm).
 */
export function PendingTopUpsCard() {
    const [topUps, setTopUps] = useState<PendingTopUp[]>([]);
    const [enabled, setEnabled] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [now, setNow] = useState(() => Date.now());

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/wallets/topups/pending", { cache: "no-store" });
            const data = await res.json().catch(() => null);
            if (!res.ok) throw new Error(data?.message ?? "No se pudieron consultar las recargas por aprobar.");
            setEnabled(data.enabled !== false);
            setTopUps(data.topUps ?? []);
            setError(null);
        } catch (err) {
            setError(err instanceof Error ? err.message : "No se pudieron consultar las recargas por aprobar.");
        } finally {
            setNow(Date.now());
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
        const timer = window.setInterval(() => void load(), REFRESH_MS);
        return () => window.clearInterval(timer);
    }, [load]);

    if (!enabled) return null;

    const waiting = topUps.filter((topUp) => !topUp.needsAttention);
    const attention = topUps.filter((topUp) => topUp.needsAttention);

    return (
        <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
                <div className="space-y-1.5">
                    <CardTitle className="flex items-center gap-2">
                        Recargas por aprobar
                        {waiting.length > 0 && <Badge variant="secondary">{waiting.length}</Badge>}
                    </CardTitle>
                    <CardDescription>
                        Transferencias Bre-B reportadas por las empresas. Finanzas las aprueba en la consola después de
                        revisar el banco.
                    </CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
                    <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Actualizar
                </Button>
            </CardHeader>
            <CardContent className="space-y-4">
                {error && <p className="text-sm text-destructive">{error}</p>}
                {attention.length > 0 && (
                    <div className="rounded-md border border-amber-400 bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                        <p className="flex items-center gap-2 font-medium">
                            <AlertTriangle className="h-4 w-4" />
                            {attention.length} recarga(s) aprobada(s) sin registrar en la wallet
                        </p>
                        <p className="mt-1">
                            Suele ser una transferencia que ya se abonó a mano. Revísala: nunca se abona dos veces.
                        </p>
                    </div>
                )}
                {!error && topUps.length === 0 && !loading && (
                    <p className="text-sm text-muted-foreground">No hay recargas por aprobar.</p>
                )}
                {topUps.length > 0 && (
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Empresa</TableHead>
                                    <TableHead className="text-right">Monto</TableHead>
                                    <TableHead>Referencia bancaria</TableHead>
                                    <TableHead>Reportada</TableHead>
                                    <TableHead>Estado</TableHead>
                                    <TableHead />
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {topUps.map((topUp) => (
                                    <TableRow key={topUp.topUpId}>
                                        <TableCell className="font-medium">
                                            {topUp.companyName}
                                            <div className="font-mono text-xs text-muted-foreground">{topUp.reference}</div>
                                        </TableCell>
                                        <TableCell className="text-right font-mono">
                                            {formatMoney(topUp.creditedAmount ?? topUp.amount, topUp.currency)}
                                        </TableCell>
                                        <TableCell className="font-mono text-xs">
                                            {topUp.bankReference ?? "—"}
                                            {topUp.evidenceCount > 0 && (
                                                <span className="ml-2 inline-flex items-center gap-1 text-muted-foreground">
                                                    <Paperclip className="h-3 w-3" />
                                                    {topUp.evidenceCount}
                                                </span>
                                            )}
                                        </TableCell>
                                        <TableCell className="whitespace-nowrap">{waitingFor(topUp.reportedAt, now)}</TableCell>
                                        <TableCell>
                                            {topUp.needsAttention ? (
                                                <Badge variant="destructive">Sin registrar</Badge>
                                            ) : (
                                                <Badge variant="outline">Por aprobar</Badge>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Button asChild variant="ghost" size="sm">
                                                <a href={topUp.reviewUrl} target="_blank" rel="noreferrer">
                                                    Revisar <ExternalLink className="ml-1 h-3 w-3" />
                                                </a>
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
