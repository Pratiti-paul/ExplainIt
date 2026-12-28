import Link from "next/link";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/cn";

export interface BrandLogoProps {
  href?: string;
  className?: string;
}

export function BrandLogo({ href = "/", className }: BrandLogoProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2.5 rounded-sm text-primary transition-opacity duration-[var(--duration-fast)] hover:opacity-90",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-sm bg-primary font-display text-display-sm font-bold leading-none text-on-primary shadow-xs"
      >
        E
      </span>
      <span className="font-display text-display-sm font-bold tracking-[var(--tracking-heading)] text-primary">
        {siteConfig.name}
      </span>
    </Link>
  );
}
