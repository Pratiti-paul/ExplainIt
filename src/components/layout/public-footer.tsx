import Link from "next/link";
import { BrandLogo } from "@/components/common";
import {
  FOOTER_NAV_COLUMNS,
  SOCIAL_PLACEHOLDERS,
} from "@/config/navigation";
import { siteConfig } from "@/config/site";

export function PublicFooter() {
  return (
    <footer className="border-t border-border-subtle bg-surface-subtle">
      <div className="mx-auto w-full max-w-[var(--container-page)] px-[var(--space-page-x)] py-14 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div className="flex max-w-sm flex-col gap-4">
            <BrandLogo href="/" />
            <p className="text-body-sm text-ink-muted">
              {siteConfig.description} Built around the discipline of clear,
              collaborative explanation.
            </p>
            <p className="font-mono text-caption text-secondary">
              {siteConfig.tagline}
            </p>
          </div>

          {FOOTER_NAV_COLUMNS.map((column) => (
            <div key={column.title} className="flex flex-col gap-3">
              <h2 className="font-sans text-body-sm font-semibold text-ink-heading">
                {column.title}
              </h2>
              <ul className="flex flex-col gap-2">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-body-sm text-ink-muted transition-colors duration-[var(--duration-fast)] hover:text-primary"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-caption text-ink-subtle">
            &copy; {new Date().getFullYear()} {siteConfig.name}. All rights
            reserved.
          </p>

          <ul
            aria-label="Social links"
            className="flex flex-wrap items-center gap-4"
          >
            {SOCIAL_PLACEHOLDERS.map((social) => (
              <li key={social.id}>
                <span
                  aria-disabled="true"
                  title={`${social.label} link coming soon`}
                  className="text-caption text-ink-subtle"
                >
                  {social.label}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
