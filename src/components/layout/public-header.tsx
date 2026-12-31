"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { BrandLogo, NavItem } from "@/components/common";
import {
  buttonVariants,
  CloseIcon,
  MenuIcon,
} from "@/components/ui";
import { PUBLIC_NAV_LINKS } from "@/config/navigation";
import {
  isPublicNavRouteActive,
  navIdFromHash,
  resolveActivePublicSection,
  type PublicSectionNavId,
  type SectionBounds,
} from "@/lib/navigation/scroll-spy";

const STICKY_HEADER_HEIGHT = 64;
const OBSERVED_SECTION_IDS = ["features", "how-it-works", "about"] as const;

function readSectionBounds(): SectionBounds[] {
  const result: SectionBounds[] = [];
  for (const id of OBSERVED_SECTION_IDS) {
    const el = document.getElementById(id);
    if (!el) continue;
    const rect = el.getBoundingClientRect();
    const top = rect.top + window.scrollY;
    result.push({
      id,
      top,
      bottom: top + rect.height,
    });
  }
  return result;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function PublicHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeHomeSection, setActiveHomeSection] =
    useState<PublicSectionNavId>("home");
  const triggerRef = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const lockedNavRef = useRef<{
    target: PublicSectionNavId;
    timer: number;
  } | null>(null);

  const clearScrollLock = useCallback(() => {
    if (lockedNavRef.current) {
      window.clearTimeout(lockedNavRef.current.timer);
      lockedNavRef.current = null;
    }
  }, []);

  const updateActiveSection = useCallback(() => {
    if (pathname !== "/") return;
    if (lockedNavRef.current) return;

    const headerHeight =
      headerRef.current?.getBoundingClientRect().height ?? STICKY_HEADER_HEIGHT;
    const sections = readSectionBounds();
    const next = resolveActivePublicSection({
      scrollY: window.scrollY,
      viewportHeight: window.innerHeight,
      documentHeight: document.documentElement.scrollHeight,
      headerHeight,
      sections,
    });
    setActiveHomeSection((prev) => (prev === next ? prev : next));
  }, [pathname]);

  // Close mobile menu on Escape or outside click and lock background scroll.
  useEffect(() => {
    if (!mobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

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
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [mobileOpen]);

  // Scroll spy active navigation on the homepage (/).
  useEffect(() => {
    if (pathname !== "/") {
      clearScrollLock();
      return;
    }

    let rafId: number | null = null;
    const scheduleUpdate = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        updateActiveSection();
      });
    };

    const handleHashChange = () => {
      clearScrollLock();
      const targetId = navIdFromHash(window.location.hash);
      if (window.location.hash) {
        setActiveHomeSection(targetId);
      } else {
        scheduleUpdate();
      }
    };

    const handleManualInterrupt = () => {
      if (lockedNavRef.current) {
        clearScrollLock();
        scheduleUpdate();
      }
    };

    const handleScrollEnd = () => {
      if (lockedNavRef.current) {
        clearScrollLock();
        scheduleUpdate();
      }
    };

    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(scheduleUpdate, {
            rootMargin: `-${STICKY_HEADER_HEIGHT}px 0px -30% 0px`,
            threshold: [0, 0.1, 0.5, 1],
          })
        : null;

    if (observer) {
      for (const id of OBSERVED_SECTION_IDS) {
        const el = document.getElementById(id);
        if (el) observer.observe(el);
      }
    }

    // Initial sync respects direct hash navigation (e.g. /communities -> /#features).
    const initialRaf = window.requestAnimationFrame(() => {
      if (window.location.hash) {
        const hashId = window.location.hash.slice(1);
        const el = document.getElementById(hashId);
        if (el) {
          setActiveHomeSection(navIdFromHash(window.location.hash));
          return;
        }
      }
      updateActiveSection();
    });

    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    window.addEventListener("hashchange", handleHashChange);
    window.addEventListener("popstate", handleHashChange);
    window.addEventListener("wheel", handleManualInterrupt, { passive: true });
    window.addEventListener("touchstart", handleManualInterrupt, {
      passive: true,
    });
    window.addEventListener("scrollend", handleScrollEnd);

    return () => {
      window.cancelAnimationFrame(initialRaf);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      observer?.disconnect();
      clearScrollLock();
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      window.removeEventListener("hashchange", handleHashChange);
      window.removeEventListener("popstate", handleHashChange);
      window.removeEventListener("wheel", handleManualInterrupt);
      window.removeEventListener("touchstart", handleManualInterrupt);
      window.removeEventListener("scrollend", handleScrollEnd);
    };
  }, [pathname, updateActiveSection, clearScrollLock]);

  function lockSectionDuringSmoothScroll(target: PublicSectionNavId) {
    clearScrollLock();
    setActiveHomeSection(target);
    const timer = window.setTimeout(() => {
      lockedNavRef.current = null;
      updateActiveSection();
    }, 650);
    lockedNavRef.current = { target, timer };
  }

  function handleNavClick(
    event: ReactMouseEvent<HTMLElement>,
    itemId: string,
    href: string,
  ) {
    if (pathname !== "/") {
      setMobileOpen(false);
      return;
    }

    const behavior: ScrollBehavior = prefersReducedMotion() ? "auto" : "smooth";

    if (itemId === "home") {
      event.preventDefault();
      if (window.location.hash || window.location.pathname !== "/") {
        window.history.pushState(null, "", "/");
      }
      lockSectionDuringSmoothScroll("home");
      window.scrollTo({ top: 0, behavior });
      setMobileOpen(false);
      return;
    }

    if (href.startsWith("#")) {
      const targetEl = document.getElementById(href.slice(1));
      if (!targetEl) return;

      event.preventDefault();
      const headerHeight =
        headerRef.current?.getBoundingClientRect().height ??
        STICKY_HEADER_HEIGHT;
      const targetTop = Math.max(
        0,
        targetEl.getBoundingClientRect().top + window.scrollY - headerHeight,
      );

      if (window.location.hash !== href) {
        window.history.pushState(null, "", href);
      }

      lockSectionDuringSmoothScroll(navIdFromHash(href));
      window.scrollTo({ top: targetTop, behavior });
      setMobileOpen(false);
    }
  }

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
        <div
          className="flex items-center md:justify-self-start"
          onClick={(event) => {
            if ((event.target as HTMLElement).closest("a")) {
              handleNavClick(event, "home", "/");
            }
          }}
        >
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
              <div
                key={item.id}
                onClick={(event) => {
                  if ((event.target as HTMLElement).closest("a")) {
                    handleNavClick(event, item.id, item.href);
                  }
                }}
              >
                <NavItem
                  href={href}
                  label={item.label}
                  active={isPublicNavRouteActive(
                    pathname,
                    item.id,
                    item.href,
                    activeHomeSection,
                  )}
                  variant="header"
                  className="whitespace-nowrap"
                />
              </div>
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
          className="max-h-[calc(100svh-4rem)] overflow-y-auto border-t border-border-subtle bg-surface-elevated px-[var(--space-page-x)] pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 shadow-popover md:hidden"
        >
          <nav aria-label="Mobile primary" className="flex flex-col gap-1">
            {PUBLIC_NAV_LINKS.map((item) => {
              const href =
                pathname !== "/" && item.href.startsWith("#")
                  ? `/${item.href}`
                  : item.href;
              return (
                <div
                  key={item.id}
                  onClick={(event) => {
                    if ((event.target as HTMLElement).closest("a")) {
                      handleNavClick(event, item.id, item.href);
                    }
                  }}
                >
                  <NavItem
                    href={href}
                    label={item.label}
                    active={isPublicNavRouteActive(
                      pathname,
                      item.id,
                      item.href,
                      activeHomeSection,
                    )}
                    variant="sidebar"
                    onNavigate={() => setMobileOpen(false)}
                  />
                </div>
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
