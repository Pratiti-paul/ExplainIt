import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "blush";

export type ButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-on-primary shadow-sm hover:bg-primary-hover active:bg-primary-active border border-transparent",
  secondary:
    "bg-secondary text-on-secondary shadow-xs hover:bg-secondary-hover border border-transparent",
  outline:
    "bg-surface-elevated text-primary border border-border-strong hover:bg-surface-subtle",
  ghost:
    "bg-transparent text-ink hover:bg-surface-subtle hover:text-primary border border-transparent",
  blush:
    "bg-blush text-primary border border-border hover:bg-tertiary-soft/80",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-9 px-3.5 py-1.5 text-body-sm rounded-sm gap-1.5",
  md: "min-h-10 px-5 py-2 text-body-sm rounded-md gap-2",
  lg: "min-h-12 px-6 py-3 text-body rounded-md gap-2.5",
};

export function buttonVariants({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}): string {
  return cn(
    "inline-flex items-center justify-center font-medium transition-colors duration-[var(--duration-fast)] ease-[var(--ease-editorial)] disabled:pointer-events-none disabled:opacity-50",
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    className,
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  variant = "primary",
  size = "md",
  type = "button",
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonVariants({ variant, size, className })}
      {...props}
    />
  );
}
