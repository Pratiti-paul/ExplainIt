import { cn } from "@/lib/cn";
import type { CourseCoverTone } from "../types";

const TONE_STYLES: Record<
  CourseCoverTone,
  {
    surface: string;
    ring: string;
    accent: string;
    codeBg: string;
    codeText: string;
    text: string;
  }
> = {
  burgundy: {
    surface: "bg-gradient-to-br from-primary via-primary to-secondary",
    ring: "border-blush/25",
    accent: "bg-blush/20",
    codeBg: "bg-surface/15 border-blush/30",
    codeText: "text-blush",
    text: "text-on-primary",
  },
  wine: {
    surface: "bg-gradient-to-br from-secondary via-secondary to-primary",
    ring: "border-blush/30",
    accent: "bg-tertiary/30",
    codeBg: "bg-surface/15 border-blush/30",
    codeText: "text-blush",
    text: "text-on-secondary",
  },
  rose: {
    surface: "bg-gradient-to-br from-tertiary/85 via-secondary/90 to-primary",
    ring: "border-surface/30",
    accent: "bg-blush/25",
    codeBg: "bg-surface/20 border-surface/30",
    codeText: "text-surface",
    text: "text-on-primary",
  },
  scholar: {
    surface: "bg-gradient-to-br from-primary/95 via-secondary/85 to-tertiary/80",
    ring: "border-blush/30",
    accent: "bg-surface/15",
    codeBg: "bg-surface/15 border-blush/30",
    codeText: "text-blush",
    text: "text-on-primary",
  },
  plum: {
    surface: "bg-gradient-to-br from-primary-active via-primary to-secondary/90",
    ring: "border-tertiary/35",
    accent: "bg-tertiary/20",
    codeBg: "bg-surface/12 border-tertiary/35",
    codeText: "text-blush",
    text: "text-on-primary",
  },
  blush: {
    surface: "bg-gradient-to-br from-blush via-blush/85 to-tertiary/40",
    ring: "border-primary/15",
    accent: "bg-primary/10",
    codeBg: "bg-surface-elevated/85 border-border-strong/50",
    codeText: "text-primary",
    text: "text-ink-heading",
  },
};

function isSafeThumbnailUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("/")
  );
}

export interface CourseCoverProps {
  tone: CourseCoverTone;
  code: string;
  title: string;
  thumbnail?: string | null;
  size?: "card" | "featured";
  className?: string;
}

export function CourseCover({
  tone,
  code,
  title,
  thumbnail,
  size = "card",
  className,
}: CourseCoverProps) {
  const styles = TONE_STYLES[tone];
  const hasThumbnail = isSafeThumbnailUrl(thumbnail);

  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative flex overflow-hidden p-5",
        size === "featured"
          ? "min-h-56 flex-col justify-between rounded-xl sm:min-h-72 sm:p-7"
          : "aspect-[16/9] flex-col justify-between rounded-t-card",
        styles.surface,
        styles.text,
        className,
      )}
    >
      {hasThumbnail ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={thumbnail}
            alt=""
            className="pointer-events-none absolute inset-0 size-full object-cover"
          />
          <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-primary/85 via-primary/35 to-primary/20" />
        </>
      ) : (
        <>
          <span
            className={cn(
              "pointer-events-none absolute -end-8 -top-8 rounded-pill border",
              size === "featured" ? "size-48" : "size-32",
              styles.ring,
            )}
          />
          <span
            className={cn(
              "pointer-events-none absolute -bottom-10 -end-4 rounded-pill",
              size === "featured" ? "size-40" : "size-28",
              styles.accent,
            )}
          />
          <span
            className={cn(
              "pointer-events-none absolute bottom-4 start-1/2 h-px w-2/3 -translate-x-1/2 opacity-30",
              tone === "blush" ? "bg-primary" : "bg-blush",
            )}
          />
        </>
      )}

      <div className="relative flex items-center justify-between gap-2">
        <span
          className={cn(
            "inline-flex items-center rounded-pill border px-2.5 py-0.5 font-mono text-[0.6875rem] font-medium tracking-[0.06em]",
            hasThumbnail
              ? "border-blush/35 bg-primary/55 text-blush backdrop-blur-[2px]"
              : cn(styles.codeBg, styles.codeText),
          )}
        >
          {code}
        </span>
      </div>

      <p
        className={cn(
          "relative font-display font-bold leading-tight tracking-tight",
          hasThumbnail ? "text-on-primary" : "",
          size === "featured"
            ? "max-w-xs text-display-md sm:text-display-lg"
            : "line-clamp-2 max-w-[16rem] text-[1.2rem]",
        )}
      >
        {title}
      </p>
    </div>
  );
}
