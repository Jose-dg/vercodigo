"use client";

import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { StoreOption } from "./use-stores";

export function StoreSelect({ stores, value, onChange }: { stores: StoreOption[]; value: string; onChange: (value: string) => void }) {
    return (
        <div className="space-y-2">
            <Label>Sede</Label>
            <Select value={value} onValueChange={onChange}>
                <SelectTrigger><SelectValue placeholder="Elige la sede" /></SelectTrigger>
                <SelectContent>
                    {stores.map((store) => (
                        <SelectItem key={store.id} value={store.id}>{store.name}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );
}
