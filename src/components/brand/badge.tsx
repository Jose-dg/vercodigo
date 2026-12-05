import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export type BadgeVariant = "neutral" | "new" | "success";

const variants: Record<BadgeVariant, string> = {
  neutral: "bg-vc-brand-soft text-vc-ink",
  new: "bg-vc-accent text-vc-on-accent",
  success: "border border-vc-line bg-vc-surface-raised text-vc-success",
};

export function Badge({ variant = "neutral", children, className }: { variant?: BadgeVariant; children: ReactNode; className?: string }) {
  return (
    <span className={cn("vc-label inline-flex items-center min-h-6 rounded-vc-sm px-vc-2", variants[variant], className)}>
      {children}
    </span>
  );
}
