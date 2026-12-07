"use client";

import { useEffect, useState } from "react";

export type StoreOption = { id: string; name: string };

/** Sedes de la empresa del usuario (para quien no tiene una sede fija). */
export function useStores(enabled: boolean) {
    const [stores, setStores] = useState<StoreOption[]>([]);
    useEffect(() => {
        if (!enabled) return;
        let cancelled = false;
        fetch("/api/stores", { cache: "no-store" })
            .then((response) => (response.ok ? response.json() : []))
            .then((rows: { id: string; name: string; isActive?: boolean }[]) => {
                if (!cancelled) setStores(rows.filter((row) => row.isActive !== false).map(({ id, name }) => ({ id, name })));
            })
            .catch(() => undefined);
        return () => {
            cancelled = true;
        };
    }, [enabled]);
    return stores;
}
