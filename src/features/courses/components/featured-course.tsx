import Link from "next/link";
import { ArrowRightIcon, Badge, buttonVariants } from "@/components/ui";
import type { SampleCourse } from "../types";
import { CourseCover } from "./course-cover";

export interface FeaturedCourseProps {
  course: SampleCourse;
}

export function FeaturedCourse({ course }: FeaturedCourseProps) {
  return (
    <section
      aria-label="Featured course"
      className="overflow-hidden rounded-2xl border border-border bg-surface-elevated shadow-card"
    >
      <div className="grid gap-0 lg:grid-cols-[1.05fr_1fr]">
        <div className="p-4 sm:p-5 lg:p-6">
          <CourseCover
            tone={course.coverTone}
            code={course.coverCode}
            title={course.title}
            size="featured"
            className="h-full"
          />
        </div>

        <div className="flex flex-col justify-center gap-4 px-5 pb-6 pt-2 sm:px-7 sm:pb-7 lg:px-8 lg:py-8">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="primary" className="font-mono uppercase tracking-[0.05em]">
              Featured Course
            </Badge>
            <Badge variant="blush">{course.category}</Badge>
            <Badge variant="outline">{course.difficulty}</Badge>
          </div>

          <div>
            <h2 className="font-display text-display-md font-bold leading-tight text-ink-heading sm:text-display-lg">
              {course.title}
            </h2>
            <p className="mt-2.5 max-w-xl text-body-sm leading-relaxed text-ink-muted sm:text-body">
              {course.shortDescription}
            </p>
          </div>

          <dl className="flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-border-subtle py-3 text-caption text-ink-muted">
            <div>
              <dt className="sr-only">Instructor</dt>
              <dd className="font-medium text-ink-heading">
                {course.instructor.name}
              </dd>
            </div>
            <div className="font-mono">
              <dt className="sr-only">Lessons</dt>
              <dd>{course.lessonCount} lessons</dd>
            </div>
            <div className="font-mono">
              <dt className="sr-only">Estimated duration</dt>
              <dd>{course.durationLabel}</dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href={`/courses/${course.slug}`}
              className={buttonVariants({
                variant: "primary",
                size: "md",
              })}
            >
              <span>View Course</span>
              <ArrowRightIcon className="size-4" />
            </Link>
            <span className="font-mono text-[0.6875rem] text-ink-subtle">
              Sample preview curriculum
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
