import Link from "next/link";
import type { ReactNode } from "react";
import { BrandLogo } from "@/components/common";
import { Card } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/cn";

export interface AuthShellAsideCopy {
  heading: string;
  description: string;
  processStrip: string;
  footer: string;
}

export interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
  aside?: AuthShellAsideCopy;
  compact?: boolean;
}

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
  aside,
  compact = false,
}: AuthShellProps) {
  const asideHeading = aside?.heading ?? siteConfig.tagline;
  const asideDescription =
    aside?.description ??
    "Join a calm, academic workspace built for asking better questions, articulating ideas clearly, and verifying understanding together.";
  const asideProcess =
    aside?.processStrip ?? "question → explanation → review → mastery";
  const asideFooter =
    aside?.footer ??
    "Protected with hashed credentials, HTTP-only session cookies, and single-use password recovery tokens.";

  return (
    <div
      className={cn(
        "flex flex-col overflow-x-clip bg-surface text-ink",
        compact ? "min-h-svh" : "min-h-screen",
      )}
    >
      <header className="border-b border-border-subtle bg-surface/92">
        <div
          className={cn(
            "mx-auto flex w-full max-w-[var(--container-page)] items-center justify-between gap-3 px-[var(--space-page-x)]",
            compact ? "min-h-13 sm:min-h-14" : "min-h-16",
          )}
        >
          <BrandLogo href="/" />
          <Link
            href="/"
            className="shrink-0 whitespace-nowrap text-caption text-ink-muted transition-colors hover:text-primary sm:text-body-sm"
          >
            &larr; Back to home
          </Link>
        </div>
      </header>

      <main
        className={cn(
          "mx-auto grid w-full max-w-[var(--container-page)] flex-1 items-center px-[var(--space-page-x)] lg:grid-cols-[0.92fr_1.08fr]",
          compact
            ? "min-h-[calc(100svh-3.5rem)] gap-6 py-5 sm:py-6 lg:gap-12 lg:py-4"
            : "gap-10 py-10 sm:py-14 lg:gap-16",
        )}
      >
        {/* Editorial scholar aside on desktop */}
        <aside
          aria-label="About ExplainIt"
          className={cn(
            "hidden flex-col justify-between rounded-xl border border-border bg-blush/55 lg:flex",
            compact ? "p-8" : "p-10",
          )}
        >
          <div
            className={cn(
              "flex flex-col items-start",
              compact ? "gap-3.5" : "gap-5",
            )}
          >
            <h2 className="font-display text-display-lg font-bold leading-tight text-primary">
              {asideHeading}
            </h2>
            <p className="max-w-md text-body leading-relaxed text-ink-muted">
              {asideDescription}
            </p>
          </div>

          <div
            className={cn(
              "flex flex-col border-t border-border-strong/35",
              compact ? "mt-8 gap-3 pt-5" : "mt-12 gap-4 pt-6",
            )}
          >
            <div className="overflow-x-auto rounded-md border border-border bg-surface-elevated/85 px-4 py-2.5 font-mono text-code text-primary">
              {asideProcess}
            </div>
            <p className="text-caption text-ink-subtle">{asideFooter}</p>
          </div>
        </aside>

        {/* Auth form card */}
        <div
          className={cn(
            "mx-auto w-full",
            compact ? "max-w-[30rem]" : "max-w-md",
          )}
        >
          <Card
            variant="elevated"
            className={compact ? "p-5 sm:px-6 sm:py-5" : "p-6 sm:p-8"}
          >
            <div
              className={cn(
                "flex flex-col",
                compact ? "mb-3.5 gap-1" : "mb-6 gap-1.5",
              )}
            >
              <h1
                className={cn(
                  "font-display font-bold leading-tight text-primary",
                  compact ? "text-[1.75rem]" : "text-display-md",
                )}
              >
                {title}
              </h1>
              <p className="text-body-sm text-ink-muted">{subtitle}</p>
            </div>

            {children}

            {footer ? (
              <div
                className={cn(
                  "border-t border-border-subtle text-center text-body-sm text-ink-muted",
                  compact ? "mt-3.5 pt-3" : "mt-6 pt-5",
                )}
              >
                {footer}
              </div>
            ) : null}
          </Card>
        </div>
      </main>
    </div>
  );
}
