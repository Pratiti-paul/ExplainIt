export type PublicSectionNavId = "home" | "explore" | "about" | null;

export interface SectionBounds {
  id: "features" | "how-it-works" | "about";
  top: number;
  bottom: number;
}

const SECTION_TO_NAV_ID: Record<SectionBounds["id"], PublicSectionNavId> = {
  features: "explore",
  "how-it-works": null,
  about: "about",
};

/**
 * Deterministically maps viewport scroll position and section bounds to the
 * active public navbar item, accounting for the sticky header height and
 * short footer sections that cannot reach the top of tall viewports.
 */
export function resolveActivePublicSection({
  scrollY,
  viewportHeight,
  documentHeight,
  headerHeight,
  sections,
}: {
  scrollY: number;
  viewportHeight: number;
  documentHeight: number;
  headerHeight: number;
  sections: readonly SectionBounds[];
}): PublicSectionNavId {
  const safeScrollY = Math.max(0, scrollY);

  // At the very top of the page, always highlight Home.
  if (safeScrollY <= 16) {
    return "home";
  }

  // At the very bottom of the page, highlight About so compact footers
  // register as active even on tall desktop monitors.
  const hasAbout = sections.some((section) => section.id === "about");
  if (
    hasAbout &&
    documentHeight > viewportHeight &&
    safeScrollY + viewportHeight >= documentHeight - 8
  ) {
    return "about";
  }

  const probeY =
    safeScrollY + headerHeight + Math.min(120, Math.round(viewportHeight * 0.22));

  const sorted = [...sections].sort((a, b) => a.top - b.top);
  if (sorted.length === 0 || probeY < sorted[0].top) {
    return "home";
  }

  for (const section of sorted) {
    if (probeY >= section.top && probeY < section.bottom) {
      return SECTION_TO_NAV_ID[section.id];
    }
  }

  const last = sorted[sorted.length - 1];
  return SECTION_TO_NAV_ID[last.id];
}

/**
 * Resolves the active navbar item from a URL hash (`#features`, `#about`, etc.).
 */
export function navIdFromHash(hash: string): PublicSectionNavId {
  const normalized = hash.trim().replace(/^#/, "").toLowerCase();
  if (!normalized) return "home";
  if (normalized === "features") return "explore";
  if (normalized === "how-it-works") return null;
  if (normalized === "about") return "about";
  return "home";
}

/**
 * Resolves active navbar state for non-home routes using pathname matching.
 */
export function isPublicNavRouteActive(
  pathname: string,
  itemId: string,
  href: string,
  activeHomeSection: PublicSectionNavId,
): boolean {
  if (pathname === "/") {
    return activeHomeSection === itemId;
  }
  if (itemId === "home" || href.startsWith("#")) {
    return false;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
