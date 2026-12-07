"use client";

import { useState } from "react";
import { QrCode } from "lucide-react";

import { QRScannerModal } from "@/components/activation/QRScannerModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Código del bono: se teclea (con o sin guiones) o se lee el QR con la cámara. */
export function CodeField({
    id,
    value,
    onChange,
    onScanned,
    disabled,
}: {
    id: string;
    value: string;
    onChange: (value: string) => void;
    onScanned?: (value: string) => void;
    disabled?: boolean;
}) {
    const [scanning, setScanning] = useState(false);
    return (
        <div className="space-y-2">
            <Label htmlFor={id}>Código del bono</Label>
            <div className="flex gap-2">
                <Input
                    id={id}
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    placeholder="XXXX-XXXX-XXXX"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    className="font-mono uppercase tracking-wider"
                    disabled={disabled}
                />
                <Button type="button" variant="outline" onClick={() => setScanning(true)} disabled={disabled}>
                    <QrCode className="size-4" />
                    <span className="sr-only sm:not-sr-only">Escanear</span>
                </Button>
            </div>
            <QRScannerModal
                open={scanning}
                onClose={() => setScanning(false)}
                onScan={(text) => {
                    setScanning(false);
                    onChange(text);
                    onScanned?.(text);
                }}
            />
        </div>
    );
}
