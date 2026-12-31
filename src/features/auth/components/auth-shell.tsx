import Link from "next/link";
import type { ReactNode } from "react";
import { BrandLogo } from "@/components/common";
import { Card } from "@/components/ui";
import { siteConfig } from "@/config/site";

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
}

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
  aside,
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
    <div className="flex min-h-screen flex-col bg-surface text-ink">
      <header className="border-b border-border-subtle bg-surface/92">
        <div className="mx-auto flex min-h-16 w-full max-w-[var(--container-page)] items-center justify-between px-[var(--space-page-x)]">
          <BrandLogo href="/" />
          <Link
            href="/"
            className="text-body-sm text-ink-muted transition-colors hover:text-primary"
          >
            &larr; Back to home
          </Link>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-[var(--container-page)] flex-1 items-center gap-10 px-[var(--space-page-x)] py-10 sm:py-14 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
        {/* Editorial scholar aside on desktop */}
        <aside
          aria-label="About ExplainIt"
          className="hidden flex-col justify-between rounded-xl border border-border bg-blush/55 p-10 lg:flex"
        >
          <div className="flex flex-col items-start gap-5">
            <h2 className="font-display text-display-lg font-bold text-primary">
              {asideHeading}
            </h2>
            <p className="max-w-md text-body text-ink-muted">
              {asideDescription}
            </p>
          </div>

          <div className="mt-12 flex flex-col gap-4 border-t border-border-strong/35 pt-6">
            <div className="rounded-md border border-border bg-surface-elevated/85 px-4 py-3 font-mono text-code text-primary">
              {asideProcess}
            </div>
            <p className="text-caption text-ink-subtle">{asideFooter}</p>
          </div>
        </aside>

        {/* Auth form card */}
        <div className="mx-auto w-full max-w-md">
          <Card variant="elevated" className="p-6 sm:p-8">
            <div className="mb-6 flex flex-col gap-1.5">
              <h1 className="font-display text-display-md font-bold text-primary">
                {title}
              </h1>
              <p className="text-body-sm text-ink-muted">{subtitle}</p>
            </div>

            {children}

            {footer ? (
              <div className="mt-6 border-t border-border-subtle pt-5 text-center text-body-sm text-ink-muted">
                {footer}
              </div>
            ) : null}
          </Card>
        </div>
      </main>
    </div>
  );
}
