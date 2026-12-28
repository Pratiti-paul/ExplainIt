import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface NavItemProps {
  href: string;
  label: string;
  icon?: ReactNode;
  active?: boolean;
  disabled?: boolean;
  variant?: "sidebar" | "header";
  badge?: string;
  onNavigate?: () => void;
  className?: string;
}

export function NavItem({
  href,
  label,
  icon,
  active = false,
  disabled = false,
  variant = "sidebar",
  badge,
  onNavigate,
  className,
}: NavItemProps) {
  const baseClasses =
    variant === "sidebar"
      ? cn(
          "group relative flex min-h-10 w-full items-center gap-3 rounded-sm px-3 py-2 text-body-sm transition-colors duration-[var(--duration-fast)] ease-[var(--ease-editorial)]",
          active
            ? "bg-blush/85 font-medium text-primary border-s-2 border-primary"
            : disabled
              ? "cursor-not-allowed text-ink-subtle/75 border-s-2 border-transparent"
              : "text-ink-muted hover:bg-surface-subtle hover:text-primary border-s-2 border-transparent",
        )
      : cn(
          "inline-flex min-h-9 items-center gap-1.5 rounded-sm px-3 py-1.5 text-body-sm transition-colors duration-[var(--duration-fast)] ease-[var(--ease-editorial)]",
          active
            ? "font-medium text-primary underline decoration-tertiary decoration-2 underline-offset-[6px]"
            : "text-ink-muted hover:bg-surface-subtle hover:text-primary",
        );

  const innerContent = (
    <>
      {icon ? (
        <span
          aria-hidden="true"
          className={cn(
            "flex size-4 shrink-0 items-center justify-center",
            active ? "text-primary" : "text-current",
          )}
        >
          {icon}
        </span>
      ) : null}
      <span className="truncate">{label}</span>
      {badge ? (
        <span className="ms-auto rounded-pill border border-border bg-surface px-2 py-0.5 font-mono text-[0.6875rem] leading-none text-ink-subtle">
          {badge}
        </span>
      ) : null}
    </>
  );

  if (disabled) {
    return (
      <button
        type="button"
        aria-disabled="true"
        className={cn(baseClasses, className)}
        onClick={(event) => event.preventDefault()}
        title={`${label} — coming in a future phase`}
      >
        {innerContent}
      </button>
    );
  }

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      onClick={onNavigate}
      className={cn(baseClasses, className)}
    >
      {innerContent}
    </Link>
  );
}
