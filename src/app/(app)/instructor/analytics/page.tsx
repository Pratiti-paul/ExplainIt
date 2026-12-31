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
import { getInstructorAnalyticsData } from "@/features/courses/instructor-service";
import type { CourseDifficultyDb } from "@/features/courses/types";
import { formatShortDate } from "@/features/dashboard/activity-utils";
import { requireAuthorizedInstructor } from "@/lib/auth/instructor";

export const metadata: Metadata = {
  title: "Course Analytics",
  description: "Track student enrollments and completion across your ExplainIt courses.",
};

export const dynamic = "force-dynamic";

const DIFFICULTY_LABEL: Record<CourseDifficultyDb, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
};

export default async function InstructorAnalyticsPage() {
  const user = await requireAuthorizedInstructor("/instructor/analytics");
  const data = await getInstructorAnalyticsData(user.id);

  const summary = data?.summary ?? {
    totalCourses: 0,
    publishedCourses: 0,
    totalEnrollments: 0,
    uniqueStudents: 0,
    completedEnrollments: 0,
    averageCompletionPercent: null,
  };
  const courses = data?.courses ?? [];
  const recentEnrollments = data?.recentEnrollments ?? [];
  const maxEnrollments = courses.reduce(
    (max, course) => Math.max(max, course.enrollmentCount),
    0,
  );

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-4 border-b border-border-subtle pb-6 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading
          as="h1"
          eyebrow={`Instructor Portal · @${user.username}`}
          title="Course Analytics"
          description="Monitor real enrollment volume, learner reach, and completion rates across the courses you own."
        />

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <Link
            href="/instructor/courses"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            My Courses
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

      {/* Summary Metrics */}
      <section aria-label="Analytics summary">
        <div className="grid grid-cols-1 gap-3.5 min-[380px]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          <Card className="p-4 sm:p-5">
            <p className="text-caption font-medium text-ink-muted">
              Total Enrollments
            </p>
            <p className="mt-3 font-display text-display-md font-bold leading-none tabular-nums text-ink-heading">
              {summary.totalEnrollments}
            </p>
            <p className="mt-1.5 font-mono text-[0.6875rem] text-ink-subtle">
              Across {summary.totalCourses}{" "}
              {summary.totalCourses === 1 ? "course" : "courses"}
            </p>
          </Card>

          <Card className="p-4 sm:p-5">
            <p className="text-caption font-medium text-ink-muted">
              Unique Students
            </p>
            <p className="mt-3 font-display text-display-md font-bold leading-none tabular-nums text-ink-heading">
              {summary.uniqueStudents}
            </p>
            <p className="mt-1.5 font-mono text-[0.6875rem] text-ink-subtle">
              Distinct enrolled accounts
            </p>
          </Card>

          <Card className="p-4 sm:p-5">
            <p className="text-caption font-medium text-ink-muted">
              Completed Enrollments
            </p>
            <p className="mt-3 font-display text-display-md font-bold leading-none tabular-nums text-success">
              {summary.completedEnrollments}
            </p>
            <p className="mt-1.5 font-mono text-[0.6875rem] text-ink-subtle">
              {summary.publishedCourses} published{" "}
              {summary.publishedCourses === 1 ? "course" : "courses"}
            </p>
          </Card>

          <Card className="p-4 sm:p-5">
            <p className="text-caption font-medium text-ink-muted">
              Avg. Completion
            </p>
            <p className="mt-3 font-display text-display-md font-bold leading-none tabular-nums text-ink-heading">
              {summary.averageCompletionPercent !== null
                ? `${summary.averageCompletionPercent}%`
                : "—"}
            </p>
            <p className="mt-1.5 font-mono text-[0.6875rem] text-ink-subtle">
              Based on published lessons
            </p>
          </Card>
        </div>
      </section>

      {/* Main Analytics Grid */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:items-start">
        <Card className="min-w-0 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-display-sm font-bold text-ink-heading">
                Per-Course Performance
              </h2>
              <p className="mt-0.5 text-caption text-ink-muted">
                Ranked by enrollment volume across your authored courses.
              </p>
            </div>
          </div>

          {courses.length === 0 ? (
            <div className="mt-5 flex flex-col items-center rounded-xl border border-dashed border-border bg-surface px-6 py-12 text-center">
              <span
                aria-hidden="true"
                className="mb-3 inline-flex size-11 items-center justify-center rounded-pill border border-border bg-blush/55 text-primary"
              >
                <NavGlyph name="analytics" className="size-5" />
              </span>
              <h3 className="font-display text-[1.125rem] font-bold text-ink-heading">
                No analytics yet
              </h3>
              <p className="mt-1 max-w-sm text-body-sm text-ink-muted">
                Publish a course to start tracking student enrollments and
                lesson completion rates.
              </p>
              <Link
                href="/instructor/courses/new"
                className={buttonVariants({
                  variant: "primary",
                  size: "sm",
                  className: "mt-4",
                })}
              >
                <PlusIcon className="size-3.5" />
                <span>Create Course</span>
              </Link>
            </div>
          ) : (
            <ul className="mt-5 flex flex-col gap-4">
              {courses.map((course) => {
                const enrollmentBarPercent =
                  maxEnrollments > 0
                    ? Math.round((course.enrollmentCount / maxEnrollments) * 100)
                    : 0;

                return (
                  <li
                    key={course.id}
                    className="rounded-xl border border-border-subtle bg-surface p-4"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant={course.isPublished ? "success" : "outline"}
                            className={
                              course.isPublished
                                ? "font-mono text-[0.6875rem]"
                                : "border-warning-border bg-warning-soft font-mono text-[0.6875rem] text-warning"
                            }
                          >
                            {course.isPublished ? "Published" : "Draft"}
                          </Badge>
                          <Badge variant="default" className="text-[0.6875rem]">
                            {course.category}
                          </Badge>
                          <span className="font-mono text-[0.6875rem] text-ink-subtle">
                            {DIFFICULTY_LABEL[course.difficulty]}
                          </span>
                        </div>
                        <Link
                          href={`/instructor/courses/${course.id}`}
                          className="mt-1.5 block font-display text-[1.125rem] font-bold text-ink-heading transition-colors hover:text-secondary"
                        >
                          {course.title}
                        </Link>
                        <p className="mt-0.5 font-mono text-[0.6875rem] text-ink-subtle">
                          {course.moduleCount}{" "}
                          {course.moduleCount === 1 ? "module" : "modules"} &middot;{" "}
                          {course.publishedLessonCount} published{" "}
                          {course.publishedLessonCount === 1 ? "lesson" : "lessons"}
                          {course.draftLessonCount > 0
                            ? ` (${course.draftLessonCount} draft)`
                            : ""}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {course.isPublished ? (
                          <Link
                            href={`/courses/${course.slug}`}
                            className={buttonVariants({
                              variant: "outline",
                              size: "sm",
                            })}
                          >
                            View
                          </Link>
                        ) : null}
                        <Link
                          href={`/instructor/courses/${course.id}`}
                          className={buttonVariants({
                            variant: "outline",
                            size: "sm",
                          })}
                        >
                          Manage
                          <ArrowRightIcon className="size-3.5" />
                        </Link>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <div>
                        <div className="flex items-center justify-between text-caption">
                          <span className="text-ink-muted">Enrollments</span>
                          <span className="font-mono font-medium tabular-nums text-primary">
                            {course.enrollmentCount}
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-pill bg-blush/45">
                          <div
                            className="h-full rounded-pill bg-primary transition-[width] duration-[var(--duration-normal)]"
                            style={{ width: `${enrollmentBarPercent}%` }}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-caption">
                          <span className="text-ink-muted">Avg. Completion</span>
                          <span className="font-mono font-medium tabular-nums text-ink-heading">
                            {course.averageCompletionPercent !== null
                              ? `${course.averageCompletionPercent}%`
                              : "—"}
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-pill bg-surface-subtle">
                          <div
                            className="h-full rounded-pill bg-success transition-[width] duration-[var(--duration-normal)]"
                            style={{
                              width: `${course.averageCompletionPercent ?? 0}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {/* Recent Enrollments */}
        <Card className="min-w-0 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-display-sm font-bold text-ink-heading">
              Recent Enrollments
            </h2>
            {recentEnrollments.length > 0 ? (
              <Badge variant="default" className="font-mono">
                {recentEnrollments.length}
              </Badge>
            ) : null}
          </div>

          {recentEnrollments.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-border bg-surface px-5 py-10 text-center">
              <p className="font-display text-[1.0625rem] font-bold text-ink-heading">
                No enrollments yet
              </p>
              <p className="mt-1 text-caption leading-relaxed text-ink-muted">
                When learners enroll in your published courses, recent activity
                will appear here.
              </p>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-border-subtle">
              {recentEnrollments.map((enrollment) => (
                <li
                  key={enrollment.id}
                  className="flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-body-sm font-medium text-primary">
                      @{enrollment.learnerUsername}
                    </p>
                    <Link
                      href={`/instructor/courses/${enrollment.courseId}`}
                      className="mt-0.5 block truncate text-caption text-ink-muted hover:text-primary"
                    >
                      {enrollment.courseTitle}
                    </Link>
                    <p className="mt-1 font-mono text-[0.6875rem] text-ink-subtle">
                      {enrollment.completedLessons}/
                      {enrollment.totalPublishedLessons} published lessons
                      {enrollment.completedAt ? " · Completed" : ""}
                    </p>
                  </div>

                  <span className="mt-0.5 shrink-0 font-mono text-[0.6875rem] text-ink-subtle">
                    {formatShortDate(enrollment.enrolledAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
