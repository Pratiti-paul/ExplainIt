"use client";

import { Button, NavGlyph } from "@/components/ui";
import type { SampleCourse } from "../types";
import { CourseCard } from "./course-card";

export interface CourseGridProps {
  courses: readonly SampleCourse[];
  onResetFilters?: () => void;
}

export function CourseGrid({ courses, onResetFilters }: CourseGridProps) {
  if (courses.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong/60 bg-surface-elevated px-6 py-14 text-center">
        <span
          aria-hidden="true"
          className="mb-4 inline-flex size-12 items-center justify-center rounded-pill border border-border bg-blush/55 text-primary"
        >
          <NavGlyph name="courses" className="size-5" />
        </span>
        <h3 className="font-display text-display-sm font-bold text-ink-heading">
          No courses match your search
        </h3>
        <p className="mt-1.5 max-w-md text-body-sm text-ink-muted">
          Try a broader keyword or switch back to all categories to explore the
          full catalog.
        </p>
        {onResetFilters ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onResetFilters}
            className="mt-5 cursor-pointer"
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
