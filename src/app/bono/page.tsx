"use client";

import { useEffect, useState } from "react";
import { Gift, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDay, formatMoney } from "@/components/gift-vouchers/format";

type Balance = {
    status: "INACTIVE" | "ACTIVE" | "FROZEN" | "CANCELLED";
    expired: boolean;
    balance: string;
    currency: string;
    expiresAt: string | null;
    storeName: string;
};

function statusMessage(result: Balance): string | null {
    if (result.status === "INACTIVE") return "Este bono aún no se ha activado. Pídele a la tienda que lo active al venderlo.";
    if (result.status === "FROZEN") return "Este bono está en revisión. Comunícate con la tienda.";
    if (result.status === "CANCELLED") return "Este bono fue anulado.";
    if (result.expired) return "Este bono está vencido.";
    return null;
}

export default function PublicVoucherBalancePage() {
    const [code, setCode] = useState("");
    const [result, setResult] = useState<Balance | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    async function check(value: string) {
        setLoading(true);
        setError(null);
        setResult(null);
        try {
            const response = await fetch("/api/bono/balance", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ code: value }),
                cache: "no-store",
            });
            const data = await response.json().catch(() => null);
            if (!response.ok) setError(typeof data?.message === "string" ? data.message : "No pudimos consultar el saldo.");
            else setResult(data as Balance);
        } catch {
            setError("No pudimos consultar el saldo. Revisa tu conexión.");
        } finally {
            setLoading(false);
        }
    }

    // Desde el QR: el código llega en el fragmento y se consulta solo.
    useEffect(() => {
        const fromHash = decodeURIComponent(window.location.hash.slice(1));
        if (!fromHash) return;
        setCode(fromHash);
        void check(fromHash);
    }, []);

    const message = result ? statusMessage(result) : null;

    return (
        <main className="flex min-h-dvh items-center justify-center bg-muted/30 p-4">
            <div className="w-full max-w-sm space-y-6 rounded-2xl border bg-background p-6 shadow-sm">
                <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary"><Gift className="size-5" /></span>
                    <div>
                        <h1 className="text-lg font-semibold">Saldo de tu bono</h1>
                        {result ? <p className="text-sm text-muted-foreground">{result.storeName}</p> : null}
                    </div>
                </div>

                {result && !message ? (
                    <div className="space-y-1 text-center">
                        <p className="text-sm text-muted-foreground">Saldo disponible</p>
                        <p className="text-4xl font-semibold tabular-nums">{formatMoney(result.balance, result.currency)}</p>
                        <p className="text-sm text-muted-foreground">Vence el {formatDay(result.expiresAt)}</p>
                    </div>
                ) : null}
                {message ? <p role="status" className="rounded-md border bg-muted/50 p-3 text-sm">{message}</p> : null}
                {error ? <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p> : null}

                <form
                    className="space-y-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        void check(code);
                    }}
                >
                    <div className="space-y-2">
                        <Label htmlFor="code">Código del bono</Label>
                        <Input
                            id="code"
                            value={code}
                            onChange={(event) => setCode(event.target.value)}
                            placeholder="XXXX-XXXX-XXXX"
                            autoComplete="off"
                            autoCapitalize="characters"
                            spellCheck={false}
                            className="font-mono uppercase tracking-wider"
                        />
                    </div>
                    <Button type="submit" className="w-full" disabled={loading || code.trim().length < 12}>
                        {loading ? <Loader2 className="size-4 animate-spin" /> : null}Consultar saldo
                    </Button>
                </form>
                <p className="text-xs text-muted-foreground">Para pagar con tu bono, muestra este código o el QR en la tienda. No lo compartas: quien tenga el código puede usar el saldo.</p>
            </div>
        </main>
    );
}
