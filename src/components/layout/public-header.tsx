"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BrandLogo, NavItem } from "@/components/common";
import {
  buttonVariants,
  CloseIcon,
  MenuIcon,
} from "@/components/ui";
import { PUBLIC_NAV_LINKS } from "@/config/navigation";

export function PublicHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!mobileOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileOpen(false);
        triggerRef.current?.focus();
      }
    }

    function handleClickOutside(event: MouseEvent) {
      if (
        headerRef.current &&
        !headerRef.current.contains(event.target as Node)
      ) {
        setMobileOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [mobileOpen]);

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 border-b border-border-subtle bg-surface/92 backdrop-blur-md"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-sm focus:bg-primary focus:px-4 focus:py-2 focus:text-body-sm focus:text-on-primary focus:shadow-popover"
      >
        Skip to main content
      </a>

      <div className="mx-auto flex min-h-16 w-full max-w-[var(--container-page)] items-center justify-between gap-4 px-[var(--space-page-x)]">
        <BrandLogo href="/" />

        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 md:flex"
        >
          {PUBLIC_NAV_LINKS.map((item) => (
            <NavItem
              key={item.id}
              href={item.href}
              label={item.label}
              active={item.id === "home"}
              variant="header"
            />
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <Link
            href="/dashboard"
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            Login
          </Link>
          <Link
            href="/dashboard"
            className={buttonVariants({ variant: "primary", size: "sm" })}
          >
            Sign Up
          </Link>
        </div>

        <button
          ref={triggerRef}
          type="button"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileOpen}
          aria-controls="public-mobile-menu"
          onClick={() => setMobileOpen((open) => !open)}
          className="inline-flex size-10 items-center justify-center rounded-sm border border-border bg-surface-elevated text-primary transition-colors hover:bg-surface-subtle md:hidden"
        >
          {mobileOpen ? (
            <CloseIcon className="size-5" />
          ) : (
            <MenuIcon className="size-5" />
          )}
        </button>
      </div>

      {mobileOpen ? (
        <div
          id="public-mobile-menu"
          className="border-t border-border-subtle bg-surface-elevated px-[var(--space-page-x)] py-4 shadow-popover md:hidden"
        >
          <nav aria-label="Mobile primary" className="flex flex-col gap-1">
            {PUBLIC_NAV_LINKS.map((item) => (
              <NavItem
                key={item.id}
                href={item.href}
                label={item.label}
                active={item.id === "home"}
                variant="sidebar"
                onNavigate={() => setMobileOpen(false)}
              />
            ))}
          </nav>

          <div className="mt-4 flex flex-col gap-2 border-t border-border-subtle pt-4">
            <Link
              href="/dashboard"
              onClick={() => setMobileOpen(false)}
              className={buttonVariants({
                variant: "outline",
                size: "md",
                className: "w-full",
              })}
            >
              Login
            </Link>
            <Link
              href="/dashboard"
              onClick={() => setMobileOpen(false)}
              className={buttonVariants({
                variant: "primary",
                size: "md",
                className: "w-full",
              })}
            >
              Sign Up
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
