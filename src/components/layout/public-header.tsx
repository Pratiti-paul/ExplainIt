"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BrandLogo, NavItem } from "@/components/common";
import {
  buttonVariants,
  CloseIcon,
  MenuIcon,
} from "@/components/ui";
import { PUBLIC_NAV_LINKS } from "@/config/navigation";

function isPublicNavActive(pathname: string, id: string, href: string): boolean {
  if (id === "home") return pathname === "/";
  if (href.startsWith("#")) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function PublicHeader() {
  const pathname = usePathname();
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

      <div className="mx-auto flex h-16 w-full max-w-[var(--container-page)] items-center justify-between gap-4 px-[var(--space-page-x)] md:grid md:grid-cols-[1fr_auto_1fr] md:items-center md:gap-4">
        <div className="flex items-center md:justify-self-start">
          <BrandLogo href="/" />
        </div>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 md:flex md:justify-self-center lg:gap-2"
        >
          {PUBLIC_NAV_LINKS.map((item) => {
            const href =
              pathname !== "/" && item.href.startsWith("#")
                ? `/${item.href}`
                : item.href;
            return (
              <NavItem
                key={item.id}
                href={href}
                label={item.label}
                active={isPublicNavActive(pathname, item.id, item.href)}
                variant="header"
                className="whitespace-nowrap"
              />
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 md:flex md:justify-self-end lg:gap-2.5">
          <Link
            href="/login"
            className={buttonVariants({
              variant: "ghost",
              size: "sm",
              className: "whitespace-nowrap",
            })}
          >
            Login
          </Link>
          <Link
            href="/signup"
            className={buttonVariants({
              variant: "primary",
              size: "sm",
              className: "whitespace-nowrap",
            })}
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
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-border bg-surface-elevated text-primary transition-colors hover:bg-surface-subtle md:hidden"
        >
          {mobileOpen ? (
            <CloseIcon className="h-5 w-5" />
          ) : (
            <MenuIcon className="h-5 w-5" />
          )}
        </button>
      </div>

      {mobileOpen ? (
        <div
          id="public-mobile-menu"
          className="border-t border-border-subtle bg-surface-elevated px-[var(--space-page-x)] py-4 shadow-popover md:hidden"
        >
          <nav aria-label="Mobile primary" className="flex flex-col gap-1">
            {PUBLIC_NAV_LINKS.map((item) => {
              const href =
                pathname !== "/" && item.href.startsWith("#")
                  ? `/${item.href}`
                  : item.href;
              return (
                <NavItem
                  key={item.id}
                  href={href}
                  label={item.label}
                  active={isPublicNavActive(pathname, item.id, item.href)}
                  variant="sidebar"
                  onNavigate={() => setMobileOpen(false)}
                />
              );
            })}
          </nav>

          <div className="mt-4 flex flex-col gap-2 border-t border-border-subtle pt-4">
            <Link
              href="/login"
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
              href="/signup"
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
