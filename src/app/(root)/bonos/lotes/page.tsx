"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Download, Loader2, TriangleAlert } from "lucide-react";
import { toast } from "sonner";

import { fetchJson } from "@/components/gift-vouchers/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Company = { id: string; name: string };
type BatchResult = {
    batch: { id: string; createdAt: string; quantity: number; company: Company };
    cards: { code: string; last4: string; url: string }[];
};

function csvFor(result: BatchResult): string {
    const rows = [["codigo", "ultimos4", "url_qr"], ...result.cards.map((card) => [card.code, card.last4, card.url])];
    return rows.map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(",")).join("\n");
}

function download(result: BatchResult) {
    const blob = new Blob([`﻿${csvFor(result)}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `bonos-${result.batch.company.name.replace(/[^\w-]+/g, "-").toLowerCase()}-${result.batch.id.slice(0, 8)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
}

/** Solo plataforma: los códigos del lote se descargan una vez y no se pueden recuperar. */
export default function GiftVoucherBatchesPage() {
    const [companies, setCompanies] = useState<Company[]>([]);
    const [companyId, setCompanyId] = useState("");
    const [quantity, setQuantity] = useState("50");
    const [creating, setCreating] = useState(false);
    const [result, setResult] = useState<BatchResult | null>(null);

    useEffect(() => {
        fetchJson<Company[]>("/api/companies")
            .then((rows) => setCompanies(rows.map(({ id, name }) => ({ id, name }))))
            .catch((error: Error) => toast.error(error.message));
    }, []);

    async function create() {
        setCreating(true);
        try {
            const created = await fetchJson<BatchResult>("/api/gift-vouchers/batches", {
                method: "POST",
                body: JSON.stringify({ companyId, quantity: Number(quantity) }),
            });
            setResult(created);
            download(created);
            toast.success(`Lote de ${created.batch.quantity} tarjetas creado.`);
        } catch (error) {
            toast.error((error as Error).message);
        } finally {
            setCreating(false);
        }
    }

    return (
        <main className="mx-auto w-full max-w-xl space-y-6 p-4 md:p-8">
            <div>
                <Link href="/bonos" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />Bonos</Link>
                <h1 className="mt-2 text-2xl font-semibold tracking-tight">Lote de tarjetas de bono</h1>
                <p className="text-sm text-muted-foreground">Las tarjetas salen sin saldo: la tienda les asigna el valor al venderlas.</p>
            </div>

            {result ? (
                <Card>
                    <CardHeader>
                        <CardTitle>{result.batch.quantity} tarjetas para {result.batch.company.name}</CardTitle>
                        <CardDescription>El archivo tiene el código y la URL que va en el QR de cada tarjeta.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="flex items-start gap-2 rounded-md border border-amber-600/30 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300">
                            <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                            Guarda el archivo solo hasta enviarlo a imprimir. Los códigos no se pueden volver a descargar: si se pierde, crea otro lote.
                        </p>
                    </CardContent>
                    <CardFooter className="flex flex-wrap gap-2">
                        <Button variant="outline" onClick={() => download(result)}><Download className="size-4" />Descargar de nuevo</Button>
                        <Button variant="ghost" onClick={() => setResult(null)}>Crear otro lote</Button>
                    </CardFooter>
                </Card>
            ) : (
                <Card>
                    <CardContent className="space-y-4 pt-6">
                        <div className="space-y-2">
                            <Label>Empresa</Label>
                            <Select value={companyId} onValueChange={setCompanyId}>
                                <SelectTrigger><SelectValue placeholder="Elige la empresa" /></SelectTrigger>
                                <SelectContent>{companies.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="quantity">Cantidad (máximo 500)</Label>
                            <Input id="quantity" type="number" min={1} max={500} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
                        </div>
                    </CardContent>
                    <CardFooter>
                        <Button className="w-full" onClick={create} disabled={creating || !companyId || Number(quantity) < 1 || Number(quantity) > 500}>
                            {creating ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}Crear lote y descargar
                        </Button>
                    </CardFooter>
                </Card>
            )}
        </main>
    );
}
