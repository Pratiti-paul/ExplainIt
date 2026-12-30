"use client";

import { cn } from "@/lib/cn";
import { COURSE_CATEGORIES } from "../data/sample-courses";
import type { CourseCategoryFilter } from "../types";

export interface CourseFiltersProps {
  selected: CourseCategoryFilter;
  onSelect: (category: CourseCategoryFilter) => void;
}

export function CourseFilters({ selected, onSelect }: CourseFiltersProps) {
  return (
    <div
      role="tablist"
      aria-label="Filter courses by category"
      className="flex flex-wrap items-center gap-2"
    >
      {COURSE_CATEGORIES.map((category) => {
        const isActive = category === selected;
        return (
          <button
            key={category}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelect(category)}
            className={cn(
              "inline-flex cursor-pointer items-center rounded-pill border px-3.5 py-1.5 text-caption font-medium transition-colors duration-[var(--duration-fast)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              isActive
                ? "border-primary bg-primary text-on-primary shadow-xs"
                : "border-border bg-surface-elevated text-ink-muted hover:border-border-strong hover:bg-blush/35 hover:text-primary",
            )}
          >
            {category}
          </button>
        );
      })}
    </div>
  );
}
