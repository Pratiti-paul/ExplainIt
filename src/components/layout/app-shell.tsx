"use client";

import { usePathname } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { BrandLogo, NavItem } from "@/components/common";
import {
  Avatar,
  ChevronDownIcon,
  CloseIcon,
  Input,
  MenuIcon,
  NavGlyph,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  SearchIcon,
} from "@/components/ui";
import {
  APP_SIDEBAR_ITEMS,
  INSTRUCTOR_SIDEBAR_ITEMS,
  type NavLinkItem,
} from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { isInstructorRole } from "@/lib/auth/instructor-policy";
import type { AuthenticatedUser } from "@/lib/auth/session";

const SIDEBAR_STORAGE_KEY = "explainit:sidebar-collapsed";
const SIDEBAR_STORAGE_EVENT = "explainit:sidebar-collapsed-change";
let fallbackSidebarCollapsed = false;

function subscribeSidebarCollapsed(callback: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === null || event.key === SIDEBAR_STORAGE_KEY) {
      callback();
    }
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener(SIDEBAR_STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(SIDEBAR_STORAGE_EVENT, callback);
  };
}

function getSidebarCollapsedSnapshot(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
  } catch {
    return fallbackSidebarCollapsed;
  }
}

function getSidebarCollapsedServerSnapshot(): boolean {
  return false;
}

function toggleSidebarCollapsed() {
  const next = !getSidebarCollapsedSnapshot();
  fallbackSidebarCollapsed = next;
  try {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
  } catch {
    // Fall back to in-memory preference when storage is unavailable.
  }
  window.dispatchEvent(new Event(SIDEBAR_STORAGE_EVENT));
}

export interface AppShellProps {
  user: AuthenticatedUser;
  children: ReactNode;
}

function isNavItemActive(pathname: string, href: string): boolean {
  if (href === "/instructor/courses" && pathname === "/instructor/courses/new") {
    return false;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarContent({
  pathname,
  items,
  isInstructor,
  collapsed = false,
  onNavigate,
}: {
  pathname: string;
  items: readonly NavLinkItem[];
  isInstructor: boolean;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        className={
          collapsed
            ? "flex min-h-16 shrink-0 items-center justify-center border-b border-border-subtle px-2"
            : "flex min-h-16 shrink-0 items-center justify-between gap-2 border-b border-border-subtle px-5"
        }
      >
        <BrandLogo
          href={isInstructor ? "/instructor/dashboard" : "/"}
          collapsed={collapsed}
        />
        {!collapsed && isInstructor ? (
          <span className="shrink-0 rounded-pill border border-border bg-blush/55 px-2 py-0.5 font-mono text-[0.625rem] font-medium uppercase tracking-[0.06em] text-primary">
            Studio
          </span>
        ) : null}
      </div>

      <nav
        aria-label={isInstructor ? "Instructor navigation" : "Application"}
        className={
          collapsed
            ? "flex min-h-0 flex-1 flex-col items-center gap-1 overflow-y-auto px-2 py-5"
            : "flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-3 py-5"
        }
      >
        {collapsed ? null : (
          <p className="mb-1.5 px-3 font-mono text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-ink-subtle">
            {isInstructor ? "Instructor Portal" : "Workspace"}
          </p>
        )}
        {items.map((item) => (
          <NavItem
            key={item.id}
            href={item.href}
            label={item.label}
            icon={
              item.icon ? <NavGlyph name={item.icon} className="size-4" /> : undefined
            }
            active={isNavItemActive(pathname, item.href)}
            collapsed={collapsed}
            onNavigate={onNavigate}
          />
        ))}
      </nav>
    </div>
  );
}

export function AppShell({ user, children }: AppShellProps) {
  const pathname = usePathname();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const sidebarCollapsed = useSyncExternalStore(
    subscribeSidebarCollapsed,
    getSidebarCollapsedSnapshot,
    getSidebarCollapsedServerSnapshot,
  );
  const drawerRef = useRef<HTMLDialogElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  const isInstructor = isInstructorRole(user.role);
  const sidebarItems = isInstructor ? INSTRUCTOR_SIDEBAR_ITEMS : APP_SIDEBAR_ITEMS;
  const activeItem = sidebarItems.find((item) =>
    isNavItemActive(pathname, item.href),
  );
  const isAiHelp = isNavItemActive(pathname, "/ai-help");
  const pageTitle =
    activeItem?.label ??
    (isNavItemActive(pathname, "/my-learning")
      ? "My Learning"
      : isNavItemActive(pathname, "/courses")
        ? "Courses"
        : isNavItemActive(pathname, "/questions")
          ? "Ask & Answer"
          : isNavItemActive(pathname, "/instructor/dashboard")
            ? "Dashboard"
            : isNavItemActive(pathname, "/instructor/analytics")
              ? "Course Analytics"
              : isNavItemActive(pathname, "/instructor/courses/new")
                ? "Create Course"
                : isNavItemActive(pathname, "/instructor/courses")
                  ? "My Courses"
                  : "Dashboard");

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
    <div
      className={
        isAiHelp
          ? "flex min-h-screen bg-surface text-ink lg:h-dvh lg:overflow-hidden"
          : "flex min-h-screen bg-surface text-ink"
      }
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-sm focus:bg-primary focus:px-4 focus:py-2 focus:text-body-sm focus:text-on-primary focus:shadow-popover"
      >
        Skip to main content
      </a>

      {/* Desktop persistent collapsible sidebar */}
      <aside
        id="app-desktop-sidebar"
        aria-label="Sidebar"
        className={`sticky top-0 hidden h-dvh shrink-0 flex-col overflow-hidden border-e border-border-subtle bg-surface-elevated transition-[width] duration-[var(--duration-normal)] ease-[var(--ease-editorial)] lg:flex ${
          sidebarCollapsed ? "w-16" : "w-64"
        }`}
      >
        <SidebarContent
          pathname={pathname}
          items={sidebarItems}
          isInstructor={isInstructor}
          collapsed={sidebarCollapsed}
        />
      </aside>

      {/* Mobile navigation drawer using native modal <dialog> */}
      <dialog
        ref={drawerRef}
        id="app-sidebar-drawer"
        aria-label={isInstructor ? "Instructor navigation" : "Workspace navigation"}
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
          <SidebarContent
            pathname={pathname}
            items={sidebarItems}
            isInstructor={isInstructor}
            onNavigate={closeDrawer}
          />
        </div>
      </dialog>

      {/* Main application column */}
      <div
        className={
          isAiHelp
            ? "flex min-w-0 flex-1 flex-col lg:h-dvh lg:min-h-0 lg:overflow-hidden"
            : "flex min-w-0 flex-1 flex-col"
        }
      >
        <header className="sticky top-0 z-30 flex min-h-16 shrink-0 items-center justify-between gap-4 border-b border-border-subtle bg-surface/92 px-4 backdrop-blur-md sm:px-6 lg:px-8">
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

            <button
              type="button"
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!sidebarCollapsed}
              aria-controls="app-desktop-sidebar"
              title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              onClick={toggleSidebarCollapsed}
              className="hidden size-8.5 shrink-0 cursor-pointer items-center justify-center rounded-sm text-ink-muted transition-colors hover:bg-blush/40 hover:text-primary lg:inline-flex"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpenIcon className="size-4.5" />
              ) : (
                <PanelLeftCloseIcon className="size-4.5" />
              )}
            </button>

            <div className="flex min-w-0 flex-col">
              <nav aria-label="Breadcrumb" className="hidden sm:block">
                <ol className="flex items-center gap-1.5 text-caption text-ink-subtle">
                  <li>{siteConfig.name}</li>
                  {isInstructor ? (
                    <>
                      <li aria-hidden="true">/</li>
                      <li className="text-secondary">Instructor</li>
                    </>
                  ) : null}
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
                  className="absolute end-0 top-full mt-2 w-48 max-w-[calc(100dvw-2rem)] rounded-lg border border-border bg-surface-elevated p-1.5 shadow-popover"
                >
                  <div className="border-b border-border-subtle px-3 py-2">
                    <p className="truncate font-mono text-body-sm font-medium text-primary">
                      @{user.username}
                    </p>
                  </div>
                  <div className="mt-1 flex flex-col gap-0.5">
                    <SignOutButton
                      onSignedOut={() => setProfileMenuOpen(false)}
                      className="text-ink-muted duration-[var(--duration-fast)] hover:bg-blush/55 hover:text-primary"
                    />
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <main
          id="main-content"
          className={
            isAiHelp
              ? "flex min-h-0 flex-1 flex-col bg-surface px-3 py-3 sm:px-4 sm:py-4 lg:overflow-hidden lg:px-5 lg:py-4"
              : "flex-1 bg-surface px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
          }
        >
          <div
            className={
              isAiHelp
                ? "mx-auto flex h-full min-h-0 w-full max-w-[var(--container-page)] flex-1 flex-col"
                : "mx-auto w-full max-w-[var(--container-page)]"
            }
          >
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
