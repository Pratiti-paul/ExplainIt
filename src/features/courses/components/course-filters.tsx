"use client";

import { cn } from "@/lib/cn";
import {
  COURSE_CATEGORY_FILTERS,
  COURSE_DIFFICULTY_FILTERS,
  COURSE_SORT_OPTIONS,
} from "../course-query";
import type {
  CourseCategoryFilter,
  CourseDifficultyFilter,
  CourseSortOption,
} from "../types";

export interface CourseFiltersProps {
  selectedCategory: CourseCategoryFilter;
  selectedDifficulty: CourseDifficultyFilter;
  selectedSort: CourseSortOption;
  onCategoryChange: (category: CourseCategoryFilter) => void;
  onDifficultyChange: (difficulty: CourseDifficultyFilter) => void;
  onSortChange: (sort: CourseSortOption) => void;
}

export function CourseFilters({
  selectedCategory,
  selectedDifficulty,
  selectedSort,
  onCategoryChange,
  onDifficultyChange,
  onSortChange,
}: CourseFiltersProps) {
  return (
    <div className="flex flex-col gap-3">
      <div
        role="tablist"
        aria-label="Filter courses by category"
        className="flex flex-wrap items-center gap-2"
      >
        {COURSE_CATEGORY_FILTERS.map((category) => {
          const isActive = category === selectedCategory;
          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onCategoryChange(category)}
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

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <label
            htmlFor="courses-difficulty-filter"
            className="font-mono text-[0.6875rem] uppercase tracking-[0.05em] text-ink-subtle"
          >
            Level
          </label>
          <select
            id="courses-difficulty-filter"
            value={selectedDifficulty}
            onChange={(event) =>
              onDifficultyChange(event.target.value as CourseDifficultyFilter)
            }
            className="cursor-pointer rounded-pill border border-border bg-surface-elevated px-3 py-1.5 text-caption font-medium text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {COURSE_DIFFICULTY_FILTERS.map((level) => (
              <option key={level} value={level}>
                {level === "All" ? "All levels" : level}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="courses-sort-filter"
            className="font-mono text-[0.6875rem] uppercase tracking-[0.05em] text-ink-subtle"
          >
            Sort
          </label>
          <select
            id="courses-sort-filter"
            value={selectedSort}
            onChange={(event) =>
              onSortChange(event.target.value as CourseSortOption)
            }
            className="cursor-pointer rounded-pill border border-border bg-surface-elevated px-3 py-1.5 text-caption font-medium text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {COURSE_SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
