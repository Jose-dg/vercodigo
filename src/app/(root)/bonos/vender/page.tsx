"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, Check, Copy, Loader2, MessageCircle } from "lucide-react";
import { toast } from "sonner";

import { useCurrentUser } from "@/components/auth/ability-context";
import { CodeField } from "@/components/gift-vouchers/code-field";
import { StoreSelect } from "@/components/gift-vouchers/store-select";
import { useStores } from "@/components/gift-vouchers/use-stores";
import { PAYMENT_METHODS, fetchJson, formatDay, formatMoney, newAttemptKey, type VoucherView } from "@/components/gift-vouchers/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type Form = "DIGITAL" | "PHYSICAL";
type Issued = { voucher: VoucherView; code?: string; url?: string };

function whatsappLink(phone: string, text: string) {
    const digits = phone.replace(/\D/g, "");
    const target = digits.length === 10 ? `57${digits}` : digits;
    return `https://wa.me/${target}?text=${encodeURIComponent(text)}`;
}

export default function SellGiftVoucherPage() {
    const user = useCurrentUser();
    const needsStore = !user?.storeId;
    const stores = useStores(needsStore);

    const [form, setForm] = useState<Form>("DIGITAL");
    const [code, setCode] = useState("");
    const [amount, setAmount] = useState("");
    const [storeId, setStoreId] = useState("");
    const [buyerName, setBuyerName] = useState("");
    const [buyerPhone, setBuyerPhone] = useState("");
    const [buyerEmail, setBuyerEmail] = useState("");
    const [paymentMethod, setPaymentMethod] = useState("CASH");
    const [paymentReference, setPaymentReference] = useState("");
    const [attemptKey, setAttemptKey] = useState(newAttemptKey);
    const [submitting, setSubmitting] = useState(false);
    const [issued, setIssued] = useState<Issued | null>(null);
    const [copied, setCopied] = useState(false);

    // Pesos enteros: "100.000" y "100000" valen lo mismo.
    const amountValue = Number(amount.replace(/\D/g, ""));
    const ready = amountValue > 0 && (!needsStore || storeId) && (form === "DIGITAL" || code.trim().length >= 12);

    function reset() {
        setIssued(null);
        setCode("");
        setAmount("");
        setBuyerName("");
        setBuyerPhone("");
        setBuyerEmail("");
        setPaymentReference("");
        setCopied(false);
        setAttemptKey(newAttemptKey());
    }

    async function submit(event: React.FormEvent) {
        event.preventDefault();
        if (!ready || submitting) return;
        setSubmitting(true);
        const body = {
            amount: amountValue,
            storeId: needsStore ? storeId : undefined,
            buyer: { name: buyerName, phone: buyerPhone, email: buyerEmail },
            payment: { method: paymentMethod, reference: paymentReference },
            idempotencyKey: attemptKey,
            ...(form === "PHYSICAL" ? { code } : {}),
        };
        try {
            const result = await fetchJson<Issued>(form === "DIGITAL" ? "/api/gift-vouchers" : "/api/gift-vouchers/activate", {
                method: "POST",
                body: JSON.stringify(body),
            });
            setIssued(result);
            toast.success(form === "DIGITAL" ? "Bono emitido." : "Tarjeta activada.");
        } catch (error) {
            toast.error((error as Error).message);
        } finally {
            setSubmitting(false);
        }
    }

    const shareText = useMemo(() => {
        if (!issued?.code) return "";
        return `Tu bono de regalo por ${formatMoney(issued.voucher.initialAmount, issued.voucher.currency)}.\nCódigo: ${issued.code}\nVence: ${formatDay(issued.voucher.expiresAt)}\nConsulta tu saldo: ${issued.url}`;
    }, [issued]);

    async function copyCode() {
        if (!issued?.code) return;
        await navigator.clipboard.writeText(issued.code);
        setCopied(true);
        toast.success("Código copiado.");
    }

    if (issued) {
        return (
            <main className="mx-auto w-full max-w-xl space-y-6 p-4 md:p-8">
                <Card>
                    <CardHeader>
                        <CardTitle>{issued.code ? "Bono listo para entregar" : "Tarjeta activada"}</CardTitle>
                        <CardDescription>
                            {formatMoney(issued.voucher.initialAmount, issued.voucher.currency)} · vence el {formatDay(issued.voucher.expiresAt)}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {issued.code ? (
                            <>
                                <div className="rounded-lg border bg-muted/40 p-4 text-center">
                                    <p className="font-mono text-2xl font-semibold tracking-widest">{issued.code}</p>
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    Entrega este código al cliente ahora: por seguridad no se vuelve a mostrar. Con él puede pagar en cualquiera de tus sedes y consultar su saldo.
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    <Button type="button" variant="outline" onClick={copyCode}>
                                        {copied ? <Check className="size-4" /> : <Copy className="size-4" />}Copiar código
                                    </Button>
                                    {buyerPhone.trim() ? (
                                        <Button asChild variant="outline">
                                            <a href={whatsappLink(buyerPhone, shareText)} target="_blank" rel="noreferrer"><MessageCircle className="size-4" />Enviar por WhatsApp</a>
                                        </Button>
                                    ) : null}
                                </div>
                            </>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                La tarjeta •••• {issued.voucher.codeLast4} ya tiene saldo. El cliente usa el QR o el código impreso para pagar y consultar su saldo.
                            </p>
                        )}
                    </CardContent>
                    <CardFooter className="flex flex-wrap gap-2">
                        <Button onClick={reset}>Vender otro bono</Button>
                        <Button asChild variant="ghost"><Link href={`/bonos/${issued.voucher.id}`}>Ver el bono</Link></Button>
                    </CardFooter>
                </Card>
            </main>
        );
    }

    return (
        <main className="mx-auto w-full max-w-xl space-y-6 p-4 md:p-8">
            <div>
                <Link href="/bonos" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />Bonos</Link>
                <h1 className="mt-2 text-2xl font-semibold tracking-tight">Vender bono</h1>
                <p className="text-sm text-muted-foreground">Registra el pago del cliente aquí: Vercode no cobra el bono ni lo descuenta de tu billetera.</p>
            </div>

            <form onSubmit={submit}>
                <Card>
                    <CardHeader>
                        <Tabs value={form} onValueChange={(value) => setForm(value as Form)}>
                            <TabsList className="grid w-full grid-cols-2">
                                <TabsTrigger value="DIGITAL">Código digital</TabsTrigger>
                                <TabsTrigger value="PHYSICAL">Tarjeta física</TabsTrigger>
                            </TabsList>
                            <TabsContent value="DIGITAL" className="pt-2 text-sm text-muted-foreground">
                                Se genera un código nuevo que le entregas al cliente por WhatsApp o impreso.
                            </TabsContent>
                            <TabsContent value="PHYSICAL" className="space-y-2 pt-2">
                                <p className="text-sm text-muted-foreground">Escanea o escribe el código de la tarjeta impresa que le entregas al cliente.</p>
                                <CodeField id="card-code" value={code} onChange={setCode} />
                            </TabsContent>
                        </Tabs>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="amount">Valor del bono (COP)</Label>
                            <Input id="amount" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="100000" required />
                        </div>
                        {needsStore ? <StoreSelect stores={stores} value={storeId} onChange={setStoreId} /> : null}
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                                <Label>Cómo pagó</Label>
                                <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>{PAYMENT_METHODS.map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}</SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="payment-ref">Referencia del pago (opcional)</Label>
                                <Input id="payment-ref" value={paymentReference} onChange={(e) => setPaymentReference(e.target.value)} />
                            </div>
                        </div>
                        <fieldset className="space-y-3 rounded-lg border p-3">
                            <legend className="px-1 text-sm font-medium">Cliente (opcional)</legend>
                            <div className="space-y-2">
                                <Label htmlFor="buyer-name">Nombre</Label>
                                <Input id="buyer-name" value={buyerName} onChange={(e) => setBuyerName(e.target.value)} autoComplete="off" />
                            </div>
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div className="space-y-2">
                                    <Label htmlFor="buyer-phone">WhatsApp</Label>
                                    <Input id="buyer-phone" inputMode="tel" value={buyerPhone} onChange={(e) => setBuyerPhone(e.target.value)} autoComplete="off" />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="buyer-email">Correo</Label>
                                    <Input id="buyer-email" type="email" value={buyerEmail} onChange={(e) => setBuyerEmail(e.target.value)} autoComplete="off" />
                                </div>
                            </div>
                            <p className="text-xs text-muted-foreground">Solo para ubicar el bono si el cliente pierde el código.</p>
                        </fieldset>
                    </CardContent>
                    <CardFooter>
                        <Button type="submit" className="w-full" disabled={!ready || submitting}>
                            {submitting ? <Loader2 className="size-4 animate-spin" /> : null}
                            {form === "DIGITAL" ? "Emitir bono" : "Activar tarjeta"}
                            {amountValue > 0 ? ` por ${formatMoney(amountValue)}` : ""}
                        </Button>
                    </CardFooter>
                </Card>
            </form>
        </main>
    );
}
