import Link from "next/link";
import { BackToTop, BrandLogo } from "@/components/common";
import { FOOTER_NAV_COLUMNS } from "@/config/navigation";
import { siteConfig } from "@/config/site";

export function PublicFooter() {
  return (
    <footer
      id="about"
      className="scroll-mt-20 border-t border-border-subtle bg-surface-subtle"
    >
      <div className="mx-auto w-full max-w-[var(--container-page)] px-[var(--space-page-x)] py-10 sm:py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.5fr_repeat(3,1fr)]">
          <div className="flex max-w-xs flex-col gap-3">
            <BrandLogo href="/" />
            <p className="text-body-sm leading-relaxed text-ink-muted">
              A collaborative learning platform for structured courses, clear
              explanations, and shared understanding.
            </p>
          </div>

          {FOOTER_NAV_COLUMNS.map((column) => (
            <div key={column.title} className="flex flex-col gap-2.5">
              <h2 className="font-sans text-body-sm font-semibold text-ink-heading">
                {column.title}
              </h2>
              <ul className="flex flex-col gap-1.5">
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

        <div className="mt-8 border-t border-border pt-5">
          <p className="text-caption text-ink-subtle">
            &copy; {new Date().getFullYear()} {siteConfig.name}. All rights
            reserved.
          </p>
        </div>
      </div>
      <BackToTop />
    </footer>
  );
}
