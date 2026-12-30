"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { AlertCircleIcon, Badge, buttonVariants } from "@/components/ui";
import {
  buildCoursesUrl,
  hasActiveCourseFilters,
} from "../course-query";
import type {
  CourseCatalogResult,
  CourseCategoryFilter,
  CourseDifficultyFilter,
  CourseQueryParams,
  CourseSortOption,
} from "../types";
import { CourseFilters } from "./course-filters";
import { CourseGrid } from "./course-grid";
import { CourseSearch } from "./course-search";
import { FeaturedCourse } from "./featured-course";

export interface CoursesBrowserProps {
  catalog: CourseCatalogResult;
  params: CourseQueryParams;
}

export function CoursesBrowser({ catalog, params }: CoursesBrowserProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [draftQuery, setDraftQuery] = useState(params.q);

  const isFiltering = hasActiveCourseFilters(params);

  function navigateWith(overrides: Partial<CourseQueryParams>) {
    const next: CourseQueryParams = {
      ...params,
      ...overrides,
    };
    const url = buildCoursesUrl(next);
    startTransition(() => {
      router.push(url);
    });
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigateWith({ q: draftQuery.trim(), page: 1 });
  }

  function handleSearchChange(value: string) {
    setDraftQuery(value);
    if (value === "" && params.q !== "") {
      navigateWith({ q: "", page: 1 });
    }
  }

  function handleCategoryChange(category: CourseCategoryFilter) {
    navigateWith({ category, page: 1 });
  }

  function handleDifficultyChange(difficulty: CourseDifficultyFilter) {
    navigateWith({ difficulty, page: 1 });
  }

  function handleSortChange(sort: CourseSortOption) {
    navigateWith({ sort, page: 1 });
  }

  function handleReset() {
    setDraftQuery("");
    startTransition(() => {
      router.push("/courses");
    });
  }

  const headingLabel =
    params.category === "All" ? "Published Courses" : params.category;

  return (
    <div className="flex flex-col gap-7">
      {/* Search, category, difficulty & sort controls */}
      <div className="flex flex-col gap-4">
        <form onSubmit={handleSearchSubmit} className="w-full">
          <CourseSearch value={draftQuery} onChange={handleSearchChange} />
        </form>
        <CourseFilters
          selectedCategory={params.category}
          selectedDifficulty={params.difficulty}
          selectedSort={params.sort}
          onCategoryChange={handleCategoryChange}
          onDifficultyChange={handleDifficultyChange}
          onSortChange={handleSortChange}
        />
      </div>

      {/* Error state */}
      {catalog.hasLoadError ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-error-border bg-error-soft px-4 py-4 text-body-sm text-error"
        >
          <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
          <div>
            <p className="font-medium">Unable to load courses right now</p>
            <p className="mt-0.5 text-caption">
              Please refresh the page or try again in a moment.
            </p>
          </div>
        </div>
      ) : null}

      {/* Prominent featured course (real published course only) */}
      {!catalog.hasLoadError && !isFiltering && catalog.featuredCourse ? (
        <FeaturedCourse course={catalog.featuredCourse} />
      ) : null}

      {/* Course catalog grid */}
      <section
        aria-label="Course catalog"
        aria-busy={isPending}
        className="flex flex-col gap-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-display-md font-bold text-ink-heading">
              {headingLabel}
            </h2>
            <Badge variant="default" className="font-mono">
              {catalog.totalCount}
            </Badge>
            {isPending ? (
              <span className="font-mono text-[0.6875rem] text-secondary">
                Updating...
              </span>
            ) : null}
          </div>

          {catalog.totalPages > 1 ? (
            <span className="font-mono text-[0.6875rem] text-ink-subtle">
              Page {catalog.currentPage} of {catalog.totalPages}
            </span>
          ) : null}
        </div>

        {!catalog.hasLoadError ? (
          <div className={isPending ? "opacity-70 transition-opacity" : undefined}>
            <CourseGrid
              courses={catalog.courses}
              hasActiveFilters={isFiltering}
              onResetFilters={isFiltering ? handleReset : undefined}
            />
          </div>
        ) : null}

        {/* Pagination controls */}
        {!catalog.hasLoadError && catalog.totalPages > 1 ? (
          <nav
            aria-label="Courses pagination"
            className="mt-2 flex items-center justify-between gap-3 border-t border-border-subtle pt-4"
          >
            {catalog.currentPage > 1 ? (
              <Link
                href={buildCoursesUrl({
                  ...params,
                  page: catalog.currentPage - 1,
                })}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                &larr; Previous
              </Link>
            ) : (
              <span />
            )}

            <span className="font-mono text-caption text-ink-muted">
              Page {catalog.currentPage} of {catalog.totalPages}
            </span>

            {catalog.currentPage < catalog.totalPages ? (
              <Link
                href={buildCoursesUrl({
                  ...params,
                  page: catalog.currentPage + 1,
                })}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Next &rarr;
              </Link>
            ) : (
              <span />
            )}
          </nav>
        ) : null}
      </section>
    </div>
  );
}
