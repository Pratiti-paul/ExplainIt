import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type BadgeVariant =
  | "default"
  | "primary"
  | "secondary"
  | "blush"
  | "outline"
  | "success";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: "bg-surface-subtle text-ink-muted border border-border",
  primary: "bg-primary text-on-primary border border-transparent",
  secondary: "bg-secondary text-on-secondary border border-transparent",
  blush: "bg-blush text-primary border border-border",
  outline: "bg-transparent text-secondary border border-border-strong",
  success: "bg-success-soft text-success border border-success-border",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({
  variant = "default",
  className,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-pill px-2.5 py-0.5 text-caption font-medium tracking-[var(--tracking-caption)]",
        VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    />
  );
}
