"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui";
import { filterSampleCourses } from "../data/sample-courses";
import type { CourseCategoryFilter, SampleCourse } from "../types";
import { CourseFilters } from "./course-filters";
import { CourseGrid } from "./course-grid";
import { CourseSearch } from "./course-search";
import { FeaturedCourse } from "./featured-course";

export interface CoursesBrowserProps {
  courses: readonly SampleCourse[];
}

export function CoursesBrowser({ courses }: CoursesBrowserProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] =
    useState<CourseCategoryFilter>("All");

  const featuredCourse = useMemo(
    () => courses.find((course) => course.featured) ?? courses[0] ?? null,
    [courses],
  );

  const isFiltering =
    searchQuery.trim().length > 0 || selectedCategory !== "All";

  const filteredCourses = useMemo(
    () =>
      filterSampleCourses(courses, {
        query: searchQuery,
        category: selectedCategory,
      }),
    [courses, searchQuery, selectedCategory],
  );

  function handleReset() {
    setSearchQuery("");
    setSelectedCategory("All");
  }

  return (
    <div className="flex flex-col gap-7">
      {/* Search and category filters */}
      <div className="flex flex-col gap-4">
        <CourseSearch value={searchQuery} onChange={setSearchQuery} />
        <CourseFilters
          selected={selectedCategory}
          onSelect={setSelectedCategory}
        />
      </div>

      {/* Prominent featured course (shown when browsing the full catalog) */}
      {!isFiltering && featuredCourse ? (
        <FeaturedCourse course={featuredCourse} />
      ) : null}

      {/* Course catalog grid */}
      <section aria-label="Course catalog" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-display-md font-bold text-ink-heading">
              {selectedCategory === "All" ? "All Courses" : selectedCategory}
            </h2>
            <Badge variant="default" className="font-mono">
              {filteredCourses.length}
            </Badge>
          </div>
          <span className="font-mono text-[0.6875rem] text-ink-subtle">
            Illustrative sample catalog (UI preview)
          </span>
        </div>

        <CourseGrid
          courses={filteredCourses}
          onResetFilters={isFiltering ? handleReset : undefined}
        />
      </section>
    </div>
  );
}
