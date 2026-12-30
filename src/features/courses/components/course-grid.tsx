"use client";

import { Button, NavGlyph } from "@/components/ui";
import type { CourseSummary } from "../types";
import { CourseCard } from "./course-card";

export interface CourseGridProps {
  courses: readonly CourseSummary[];
  hasActiveFilters?: boolean;
  onResetFilters?: () => void;
}

export function CourseGrid({
  courses,
  hasActiveFilters = false,
  onResetFilters,
}: CourseGridProps) {
  if (courses.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-warning-border bg-warning-soft/45 px-6 py-14 text-center">
        <span
          aria-hidden="true"
          className="mb-4 inline-flex size-12 items-center justify-center rounded-pill border border-warning-border bg-surface-elevated text-warning"
        >
          <NavGlyph name="courses" className="size-5" />
        </span>
        <h3 className="font-display text-display-sm font-bold text-ink-heading">
          {hasActiveFilters
            ? "No courses match your filters"
            : "No published courses yet"}
        </h3>
        <p className="mt-1.5 max-w-md text-body-sm text-ink-muted">
          {hasActiveFilters
            ? "Try a broader keyword or reset your filters to view all published courses."
            : "Courses are currently being prepared by instructors. Published courses will appear here soon."}
        </p>
        {hasActiveFilters && onResetFilters ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onResetFilters}
            className="mt-5 cursor-pointer bg-surface-elevated"
          >
            Reset filters
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {courses.map((course) => (
        <CourseCard key={course.id} course={course} />
      ))}
    </div>
  );
}
