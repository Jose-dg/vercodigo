import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { voucherState, type VoucherView } from "./format";

const TONE = {
    ok: "border-emerald-600/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    warn: "border-amber-600/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
    off: "border-border bg-muted text-muted-foreground",
};

export function VoucherStatusBadge({ voucher, className }: { voucher: Pick<VoucherView, "status" | "expired" | "balance">; className?: string }) {
    const state = voucherState(voucher);
    return <Badge variant="outline" className={cn(TONE[state.tone], className)}>{state.label}</Badge>;
}
