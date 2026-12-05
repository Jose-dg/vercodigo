import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ComponentProps } from "react";

import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "action" | "secondary";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-vc-brand text-vc-on-brand hover:opacity-90",
  action: "bg-vc-accent text-vc-on-accent hover:opacity-90",
  secondary: "border border-vc-ink-muted bg-transparent text-vc-ink hover:bg-vc-brand-soft",
};

/** Alto mínimo 44 px, radio md, padding horizontal space-4 y foco visible (brand o accent según el tema). */
export function buttonClass(variant: ButtonVariant = "primary", className?: string) {
  return cn(
    "vc-focus vc-body inline-flex min-h-11 items-center justify-center gap-2 rounded-vc-md px-vc-4 font-bold transition-opacity",
    "disabled:cursor-not-allowed disabled:opacity-60",
    variants[variant],
    className,
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant };

export function Button({ variant = "primary", className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />;
}

type ButtonLinkProps = ComponentProps<typeof Link> & { variant?: ButtonVariant };

/** Enlace con aspecto de botón (navegación interna o anclas). */
export function ButtonLink({ variant = "primary", className, ...props }: ButtonLinkProps) {
  return <Link className={buttonClass(variant, className)} {...props} />;
}

type ExternalButtonLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: ButtonVariant; href: string };

export function ExternalButtonLink({ variant = "primary", className, ...props }: ExternalButtonLinkProps) {
  return <a className={buttonClass(variant, className)} {...props} />;
}
