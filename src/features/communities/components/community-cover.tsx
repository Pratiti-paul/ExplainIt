import { cn } from "@/lib/cn";
import type { CommunityAccentVariant } from "../types";

const ACCENT_SURFACE_CLASSES: Record<
  CommunityAccentVariant,
  { container: string; emblem: string; line: string }
> = {
  burgundy: {
    container: "bg-gradient-to-br from-primary via-primary-hover to-secondary",
    emblem: "border-on-primary/25 bg-on-primary/12 text-on-primary",
    line: "text-on-primary/15",
  },
  wine: {
    container: "bg-gradient-to-br from-secondary via-primary to-primary-active",
    emblem: "border-on-primary/25 bg-on-primary/12 text-on-primary",
    line: "text-on-primary/15",
  },
  rose: {
    container: "bg-gradient-to-br from-tertiary via-secondary to-primary",
    emblem: "border-on-primary/30 bg-on-primary/15 text-on-primary",
    line: "text-on-primary/18",
  },
  blush: {
    container: "bg-gradient-to-br from-blush via-surface-subtle to-tertiary/45",
    emblem: "border-primary/20 bg-surface-elevated/85 text-primary",
    line: "text-primary/12",
  },
  "deep-plum": {
    container: "bg-gradient-to-br from-primary-active via-primary to-secondary",
    emblem: "border-on-primary/25 bg-on-primary/12 text-on-primary",
    line: "text-on-primary/14",
  },
  "slate-rose": {
    container: "bg-gradient-to-br from-primary-hover via-secondary to-tertiary",
    emblem: "border-on-primary/25 bg-on-primary/14 text-on-primary",
    line: "text-on-primary/16",
  },
};

export interface CommunityCoverProps {
  accent: CommunityAccentVariant;
  monogram: string;
  size?: "card" | "banner";
  className?: string;
}

export function CommunityCover({
  accent,
  monogram,
  size = "card",
  className,
}: CommunityCoverProps) {
  const styles = ACCENT_SURFACE_CLASSES[accent];

  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative overflow-hidden",
        size === "card" ? "h-24 w-full" : "h-32 w-full sm:h-40",
        styles.container,
        className,
      )}
    >
      {/* Subtle editorial geometric motif */}
      <svg
        viewBox="0 0 360 140"
        preserveAspectRatio="xMidYMid slice"
        className={cn(
          "pointer-events-none absolute inset-0 size-full",
          styles.line,
        )}
      >
        <circle
          cx="305"
          cy="25"
          r="76"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <circle
          cx="305"
          cy="25"
          r="50"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
        />
        <line
          x1="0"
          y1="108"
          x2="360"
          y2="108"
          stroke="currentColor"
          strokeWidth="0.75"
        />
        <line
          x1="28"
          y1="0"
          x2="28"
          y2="140"
          stroke="currentColor"
          strokeWidth="0.75"
        />
      </svg>

      <div
        className={cn(
          "relative flex h-full items-end",
          size === "card" ? "px-5 pb-3.5" : "px-6 pb-5 sm:px-8",
        )}
      >
        <span
          className={cn(
            "inline-flex items-center justify-center rounded-md border font-display font-bold tracking-tight backdrop-blur-[2px]",
            size === "card"
              ? "size-11 text-display-sm"
              : "size-14 text-display-md sm:size-16",
            styles.emblem,
          )}
        >
          {monogram}
        </span>
      </div>
    </div>
  );
}
