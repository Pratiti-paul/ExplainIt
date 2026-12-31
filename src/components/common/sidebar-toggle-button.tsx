"use client";

import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { cn } from "@/lib/cn";

export interface SidebarToggleButtonProps {
  expanded: boolean;
  controlsId: string;
  onToggle: () => void;
  expandedLabel?: string;
  collapsedLabel?: string;
  expandedTitle?: string;
  collapsedTitle?: string;
  size?: "sm" | "md";
  /**
   * When true, renders `hidden lg:inline-flex` without an unprefixed
   * `inline-flex` class so display utilities never conflict.
   */
  desktopOnly?: boolean;
  className?: string;
}

/**
 * Unified, borderless circular sidebar collapse/expand control using official
 * Lucide PanelLeftClose / PanelLeftOpen icons in the Editorial Scholar palette.
 */
export function SidebarToggleButton({
  expanded,
  controlsId,
  onToggle,
  expandedLabel = "Collapse sidebar",
  collapsedLabel = "Expand sidebar",
  expandedTitle = "Collapse sidebar",
  collapsedTitle = "Expand sidebar",
  size = "md",
  desktopOnly = false,
  className,
}: SidebarToggleButtonProps) {
  const label = expanded ? expandedLabel : collapsedLabel;
  const title = expanded ? expandedTitle : collapsedTitle;
  const Icon = expanded ? PanelLeftClose : PanelLeftOpen;

  return (
    <button
      type="button"
      aria-label={label}
      aria-expanded={expanded}
      aria-controls={controlsId}
      title={title}
      onClick={onToggle}
      className={cn(
        desktopOnly ? "hidden lg:inline-flex" : "inline-flex",
        "shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-muted transition-[background-color,color,transform] duration-[var(--duration-fast)] ease-[var(--ease-editorial)] hover:bg-blush/55 hover:text-primary active:scale-95 active:bg-blush/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        size === "sm" ? "h-8 w-8" : "h-9 w-9",
        className,
      )}
    >
      <Icon
        aria-hidden="true"
        strokeWidth={1.75}
        className={size === "sm" ? "h-4 w-4 shrink-0" : "h-[18px] w-[18px] shrink-0"}
      />
    </button>
  );
}
