"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BrandLogo, NavItem } from "@/components/common";
import {
  Avatar,
  BellIcon,
  ChevronDownIcon,
  CloseIcon,
  Input,
  MenuIcon,
  NavGlyph,
  SearchIcon,
} from "@/components/ui";
import { APP_SIDEBAR_ITEMS } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import type { AuthenticatedUser } from "@/lib/auth/session";

export interface AppShellProps {
  user: AuthenticatedUser;
  children: ReactNode;
}

function SidebarContent({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex min-h-16 items-center border-b border-border-subtle px-5">
        <BrandLogo href="/" />
      </div>

      <nav
        aria-label="Application"
        className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-5"
      >
        <p className="mb-1.5 px-3 font-mono text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-ink-subtle">
          Workspace
        </p>
        {APP_SIDEBAR_ITEMS.map((item) => (
          <NavItem
            key={item.id}
            href={item.href}
            label={item.label}
            icon={
              item.icon ? <NavGlyph name={item.icon} className="size-4" /> : undefined
            }
            active={pathname === item.href}
            disabled={!item.available}
            badge={item.available ? undefined : "Soon"}
            onNavigate={onNavigate}
          />
        ))}
      </nav>

      <div className="border-t border-border-subtle px-5 py-4">
        <Link
          href="/"
          onClick={onNavigate}
          className="text-caption text-ink-muted transition-colors hover:text-primary"
        >
          &larr; Back to public site
        </Link>
      </div>
    </div>
  );
}

export function AppShell({ user, children }: AppShellProps) {
  const pathname = usePathname();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerRef = useRef<HTMLDialogElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  const activeItem = APP_SIDEBAR_ITEMS.find((item) => item.href === pathname);
  const pageTitle = activeItem?.label ?? "Dashboard";

  function openDrawer() {
    const dialog = drawerRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      setDrawerOpen(true);
    }
  }

  function closeDrawer() {
    const dialog = drawerRef.current;
    if (dialog && dialog.open) {
      dialog.close();
    }
    setDrawerOpen(false);
  }

  useEffect(() => {
    if (!profileMenuOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setProfileMenuOpen(false);
      }
    }

    function handleClickOutside(event: MouseEvent) {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [profileMenuOpen]);

  return (
    <div className="flex min-h-screen bg-surface text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-sm focus:bg-primary focus:px-4 focus:py-2 focus:text-body-sm focus:text-on-primary focus:shadow-popover"
      >
        Skip to main content
      </a>

      {/* Desktop persistent sidebar */}
      <aside
        aria-label="Sidebar"
        className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-e border-border-subtle bg-surface-elevated lg:flex"
      >
        <SidebarContent pathname={pathname} />
      </aside>

      {/* Mobile navigation drawer using native modal <dialog> */}
      <dialog
        ref={drawerRef}
        id="app-sidebar-drawer"
        aria-label="Workspace navigation"
        onClose={() => setDrawerOpen(false)}
        onClick={(event) => {
          if (event.target === drawerRef.current) {
            closeDrawer();
          }
        }}
        className="m-0 h-dvh max-h-none w-72 max-w-[85dvw] border-0 border-e border-border bg-surface-elevated p-0 shadow-popover backdrop:bg-ink/35 backdrop:backdrop-blur-[2px]"
      >
        <div className="relative h-full">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={closeDrawer}
            className="absolute end-3 top-3.5 z-10 inline-flex size-9 items-center justify-center rounded-sm text-ink-muted hover:bg-surface-subtle hover:text-primary"
          >
            <CloseIcon className="size-5" />
          </button>
          <SidebarContent pathname={pathname} onNavigate={closeDrawer} />
        </div>
      </dialog>

      {/* Main application column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-4 border-b border-border-subtle bg-surface/92 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open workspace navigation"
              aria-expanded={drawerOpen}
              aria-controls="app-sidebar-drawer"
              onClick={openDrawer}
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-sm border border-border bg-surface-elevated text-primary hover:bg-surface-subtle lg:hidden"
            >
              <MenuIcon className="size-5" />
            </button>

            <div className="flex min-w-0 flex-col">
              <nav aria-label="Breadcrumb" className="hidden sm:block">
                <ol className="flex items-center gap-1.5 text-caption text-ink-subtle">
                  <li>{siteConfig.name}</li>
                  <li aria-hidden="true">/</li>
                  <li className="text-ink-muted" aria-current="page">
                    {pageTitle}
                  </li>
                </ol>
              </nav>
              <span className="truncate font-display text-display-sm font-bold leading-tight text-ink-heading sm:hidden">
                {pageTitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden w-56 sm:block md:w-72">
              <Input
                type="search"
                aria-label="Global search"
                placeholder="Search concepts, questions..."
                leadingIcon={<SearchIcon className="size-4" />}
                className="min-h-9 rounded-pill bg-surface-subtle/75"
              />
            </div>

            <button
              type="button"
              aria-label="Notifications"
              title="Notifications (coming soon)"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-pill border border-border bg-surface-elevated text-ink-muted transition-colors hover:border-border-strong hover:text-primary"
            >
              <BellIcon className="size-4" />
            </button>

            <div ref={profileMenuRef} className="relative">
              <button
                type="button"
                aria-label="User profile menu"
                aria-expanded={profileMenuOpen}
                aria-controls="topbar-profile-menu"
                onClick={() => setProfileMenuOpen((open) => !open)}
                className="inline-flex min-h-10 items-center gap-2 rounded-pill border border-border bg-surface-elevated py-1 ps-1 pe-2.5 transition-colors hover:border-border-strong"
              >
                <Avatar name={user.name} src={user.image ?? undefined} size="sm" />
                <ChevronDownIcon className="hidden size-3.5 text-ink-muted sm:block" />
              </button>

              {profileMenuOpen ? (
                <div
                  id="topbar-profile-menu"
                  className="absolute end-0 top-full mt-2 w-60 rounded-md border border-border bg-surface-elevated p-2 shadow-popover"
                >
                  <div className="border-b border-border-subtle px-3 py-2">
                    <p className="truncate text-body-sm font-medium text-ink-heading">
                      {user.name}
                    </p>
                    <p className="truncate font-mono text-caption text-secondary">
                      @{user.username}
                    </p>
                    <p className="mt-0.5 truncate text-caption text-ink-subtle">
                      {user.email}
                    </p>
                  </div>
                  <div className="mt-1 flex flex-col gap-0.5">
                    <Link
                      href="/dashboard"
                      onClick={() => setProfileMenuOpen(false)}
                      className="rounded-sm px-3 py-2 text-body-sm text-ink-muted transition-colors hover:bg-surface-subtle hover:text-primary"
                    >
                      Dashboard
                    </Link>
                    <Link
                      href="/"
                      onClick={() => setProfileMenuOpen(false)}
                      className="rounded-sm px-3 py-2 text-body-sm text-ink-muted transition-colors hover:bg-surface-subtle hover:text-primary"
                    >
                      Public Home
                    </Link>
                    <div className="my-1 border-t border-border-subtle" />
                    <SignOutButton
                      onSignedOut={() => setProfileMenuOpen(false)}
                    />
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <main
          id="main-content"
          className="flex-1 bg-surface px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
        >
          <div className="mx-auto w-full max-w-[var(--container-page)]">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
