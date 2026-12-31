import type { Metadata } from "next";
import Link from "next/link";
import { SectionHeading } from "@/components/common";
import {
  ArrowRightIcon,
  Badge,
  buttonVariants,
  Card,
  NavGlyph,
  PlusIcon,
} from "@/components/ui";
import {
  listInstructorCourses,
  type InstructorCourseListItem,
} from "@/features/courses/instructor-service";
import type { CourseDifficultyDb } from "@/features/courses/types";
import { requireAuthorizedInstructor } from "@/lib/auth/instructor";

export const metadata: Metadata = {
  title: "Instructor Courses",
  description: "Create, manage, and publish your ExplainIt courses.",
};

export const dynamic = "force-dynamic";

const DIFFICULTY_LABEL: Record<CourseDifficultyDb, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
};

function CourseRowCard({ course }: { course: InstructorCourseListItem }) {
  return (
    <Card className="flex flex-col justify-between gap-4 p-5 transition-all duration-[var(--duration-fast)] hover:border-border-strong hover:shadow-card-hover sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="blush">{course.category}</Badge>
          <Badge variant="default" className="font-mono">
            {DIFFICULTY_LABEL[course.difficulty]}
          </Badge>
          <Badge
            variant={course.isPublished ? "success" : "outline"}
            className={
              course.isPublished
                ? "font-mono"
                : "border-warning-border bg-warning-soft font-mono text-warning"
            }
          >
            {course.isPublished ? "Published" : "Draft"}
          </Badge>
        </div>

        <h3 className="mt-2 font-display text-[1.25rem] font-bold leading-snug text-ink-heading">
          {course.title}
        </h3>
        <p className="mt-1 line-clamp-2 text-body-sm text-ink-muted">
          {course.shortDescription}
        </p>

        <p className="mt-2 font-mono text-[0.6875rem] text-ink-subtle">
          {course.moduleCount}{" "}
          {course.moduleCount === 1 ? "module" : "modules"} &middot;{" "}
          {course.lessonCount}{" "}
          {course.lessonCount === 1 ? "lesson" : "lessons"} (
          {course.publishedLessonCount} published) &middot;{" "}
          {course.estimatedDuration}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
        {course.isPublished ? (
          <Link
            href={`/courses/${course.slug}`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            View Live
          </Link>
        ) : null}
        <Link
          href={`/instructor/courses/${course.id}`}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          Edit &amp; Details
        </Link>
        <Link
          href={`/instructor/courses/${course.id}#curriculum`}
          className={buttonVariants({ variant: "primary", size: "sm" })}
        >
          <span>Manage Curriculum</span>
          <ArrowRightIcon className="size-3.5" />
        </Link>
      </div>
    </Card>
  );
}

export default async function InstructorCoursesPage() {
  const user = await requireAuthorizedInstructor("/instructor/courses");
  const { drafts, published } = await listInstructorCourses(user.id);
  const totalCourses = drafts.length + published.length;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4 border-b border-border-subtle pb-6 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading
          as="h1"
          eyebrow={`Instructor Studio · @${user.username}`}
          title="My Courses"
          description="Create courses, organize modules and lessons, and control when content goes live."
        />

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <Link
            href="/courses"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Explore Courses
          </Link>
          <Link
            href="/instructor/courses/new"
            className={buttonVariants({ variant: "primary", size: "sm" })}
          >
            <PlusIcon className="size-3.5" />
            <span>Create Course</span>
          </Link>
        </div>
      </div>

      {totalCourses === 0 ? (
        <Card className="flex flex-col items-center px-6 py-14 text-center">
          <span
            aria-hidden="true"
            className="mb-4 inline-flex size-12 items-center justify-center rounded-pill border border-warning-border bg-warning-soft text-warning"
          >
            <NavGlyph name="courses" className="size-5" />
          </span>
          <h2 className="font-display text-display-sm font-bold text-ink-heading">
            You haven&apos;t created any courses yet
          </h2>
          <p className="mt-1.5 max-w-md text-body-sm text-ink-muted">
            Start a draft course to organize your syllabus into modules and
            lessons. Draft courses stay private until you choose to publish.
          </p>
          <Link
            href="/instructor/courses/new"
            className={buttonVariants({
              variant: "primary",
              size: "sm",
              className: "mt-5",
            })}
          >
            <PlusIcon className="size-3.5" />
            <span>Create Your First Course</span>
          </Link>
        </Card>
      ) : (
        <div className="flex flex-col gap-8">
          {/* Published Courses */}
          <section
            id="published"
            aria-labelledby="published-heading"
            className="flex scroll-mt-24 flex-col gap-3.5"
          >
            <div className="flex items-center gap-2.5">
              <h2
                id="published-heading"
                className="font-display text-display-md font-bold text-ink-heading"
              >
                Published
              </h2>
              <Badge variant="success" className="font-mono">
                {published.length}
              </Badge>
            </div>

            {published.length === 0 ? (
              <Card variant="subtle" className="p-6 text-center">
                <p className="text-body-sm text-ink-muted">
                  No published courses yet. Open a draft below to finish its
                  curriculum and publish when ready.
                </p>
              </Card>
            ) : (
              <div className="flex flex-col gap-3">
                {published.map((course) => (
                  <CourseRowCard key={course.id} course={course} />
                ))}
              </div>
            )}
          </section>

          {/* Draft Courses */}
          <section
            id="drafts"
            aria-labelledby="drafts-heading"
            className="flex scroll-mt-24 flex-col gap-3.5"
          >
            <div className="flex items-center gap-2.5">
              <h2
                id="drafts-heading"
                className="font-display text-display-md font-bold text-ink-heading"
              >
                Drafts
              </h2>
              <Badge
                variant="outline"
                className="border-warning-border bg-warning-soft font-mono text-warning"
              >
                {drafts.length}
              </Badge>
            </div>

            {drafts.length === 0 ? (
              <Card variant="subtle" className="p-6 text-center">
                <p className="text-body-sm text-ink-muted">
                  No draft courses right now.
                </p>
              </Card>
            ) : (
              <div className="flex flex-col gap-3">
                {drafts.map((course) => (
                  <CourseRowCard key={course.id} course={course} />
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
