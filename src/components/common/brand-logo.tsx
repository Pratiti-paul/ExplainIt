import Link from "next/link";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/cn";

export interface BrandLogoProps {
  href?: string;
  collapsed?: boolean;
  className?: string;
}

export function BrandLogo({
  href = "/",
  collapsed = false,
  className,
}: BrandLogoProps) {
  return (
    <Link
      href={href}
      aria-label={collapsed ? siteConfig.name : undefined}
      title={collapsed ? siteConfig.name : undefined}
      className={cn(
        "inline-flex items-center rounded-sm text-primary transition-opacity duration-[var(--duration-fast)] hover:opacity-90",
        collapsed ? "justify-center" : "gap-2.5",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-sm bg-primary font-display text-display-sm font-bold leading-none text-on-primary shadow-xs"
      >
        E
      </span>
      {collapsed ? null : (
        <span className="truncate font-display text-display-sm font-bold tracking-[var(--tracking-heading)] text-primary">
          {siteConfig.name}
        </span>
      )}
    </Link>
  );
}
