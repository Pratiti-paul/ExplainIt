import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRightIcon,
  Badge,
  buttonVariants,
  Card,
  NavGlyph,
  PlusIcon,
} from "@/components/ui";
import type { IconName } from "@/config/navigation";
import { getInstructorDashboardData } from "@/features/courses/instructor-service";
import type { CourseDifficultyDb } from "@/features/courses/types";
import {
  formatDashboardDate,
  formatShortDate,
  getGreetingForHour,
} from "@/features/dashboard/activity-utils";
import { requireAuthorizedInstructor } from "@/lib/auth/instructor";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: "Instructor Dashboard",
  description: "Manage your courses, enrollments, and teaching workspace on ExplainIt.",
};

export const dynamic = "force-dynamic";

interface StatCardItem {
  id: string;
  label: string;
  value: number;
  caption: string;
  href: string;
  icon: IconName;
  tone: "burgundy" | "success" | "gold";
}

const DIFFICULTY_LABEL: Record<CourseDifficultyDb, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
};

const QUICK_ACTIONS: ReadonlyArray<{
  id: string;
  title: string;
  description: string;
  href: string;
  icon: IconName;
}> = [
  {
    id: "create-course",
    title: "Create a new course",
    description: "Start a private draft and structure modules.",
    href: "/instructor/courses/new",
    icon: "create-course",
  },
  {
    id: "manage-courses",
    title: "Manage my courses",
    description: "Edit details, reorder lessons, and publish.",
    href: "/instructor/courses",
    icon: "courses",
  },
  {
    id: "course-analytics",
    title: "View course analytics",
    description: "Track enrollments and learner completion.",
    href: "/instructor/analytics",
    icon: "analytics",
  },
];

export default async function InstructorDashboardPage() {
  const user = await requireAuthorizedInstructor("/instructor/dashboard");
  const now = new Date();
  const data = await getInstructorDashboardData(user.id);
  const greeting = getGreetingForHour(now.getHours());
  const dateLabel = formatDashboardDate(now);

  const stats = data?.stats ?? {
    totalCourses: 0,
    publishedCourses: 0,
    draftCourses: 0,
    totalEnrollments: 0,
    uniqueStudents: 0,
    totalLessons: 0,
    publishedLessons: 0,
    draftLessons: 0,
    completedEnrollments: 0,
  };
  const recentCourses = data?.recentCourses ?? [];

  const statCards: StatCardItem[] = [
    {
      id: "total-courses",
      label: "Total courses created",
      value: stats.totalCourses,
      caption: `${stats.totalLessons} ${stats.totalLessons === 1 ? "lesson" : "lessons"} authored`,
      href: "/instructor/courses",
      icon: "courses",
      tone: "burgundy",
    },
    {
      id: "published-courses",
      label: "Published courses",
      value: stats.publishedCourses,
      caption: `${stats.publishedLessons} published ${stats.publishedLessons === 1 ? "lesson" : "lessons"}`,
      href: "/instructor/courses#published",
      icon: "recognition",
      tone: "success",
    },
    {
      id: "draft-courses",
      label: "Draft courses",
      value: stats.draftCourses,
      caption: `${stats.draftLessons} draft ${stats.draftLessons === 1 ? "lesson" : "lessons"}`,
      href: "/instructor/courses#drafts",
      icon: "create-course",
      tone: "gold",
    },
    {
      id: "total-enrollments",
      label: "Total student enrollments",
      value: stats.totalEnrollments,
      caption: `${stats.uniqueStudents} unique ${stats.uniqueStudents === 1 ? "learner" : "learners"}`,
      href: "/instructor/analytics",
      icon: "communities",
      tone: "burgundy",
    },
  ];

  return (
    <div className="flex flex-col gap-6 sm:gap-7">
      {/* Studio Welcome Header */}
      <section
        aria-label="Instructor welcome"
        className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-surface-elevated via-surface to-blush/55 p-6 shadow-card sm:p-8"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -end-12 -top-12 size-48 rounded-pill border border-border/80 bg-blush/35"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 end-24 size-36 rounded-pill bg-warning-soft/55"
        />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant="blush" className="font-mono uppercase tracking-[0.06em]">
                Instructor Portal
              </Badge>
              <span className="font-mono text-[0.6875rem] text-ink-subtle">
                {dateLabel}
              </span>
              <span aria-hidden="true" className="text-border-strong">
                &middot;
              </span>
              <span className="font-mono text-[0.6875rem] text-secondary">
                @{user.username}
              </span>
            </div>

            <h1 className="mt-2.5 font-display text-display-lg font-bold leading-tight tracking-tight text-ink-heading">
              {greeting}, {user.name}
            </h1>
            <p className="mt-2 max-w-xl text-body-sm leading-relaxed text-ink-muted sm:text-body">
              Oversee your curriculum, monitor student enrollments, and turn
              draft lessons into structured learning experiences.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/instructor/courses/new"
              className={buttonVariants({ variant: "primary", size: "sm" })}
            >
              <PlusIcon className="size-3.5" />
              <span>Create Course</span>
            </Link>
            <Link
              href="/instructor/courses"
              className={buttonVariants({
                variant: "outline",
                size: "sm",
                className: "bg-surface-elevated",
              })}
            >
              <span>Manage Courses</span>
              <ArrowRightIcon className="size-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Teaching KPI Strip */}
      <section aria-label="Instructor statistics">
        <div className="grid grid-cols-1 gap-3.5 min-[380px]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          {statCards.map((stat) => (
            <Link
              key={stat.id}
              href={stat.href}
              className="group block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <Card className="flex h-full flex-col justify-between p-4 transition-all duration-[var(--duration-normal)] ease-[var(--ease-editorial)] group-hover:border-border-strong group-hover:shadow-card-hover sm:p-5">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-caption font-medium text-ink-muted">
                    {stat.label}
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "inline-flex size-9 shrink-0 items-center justify-center rounded-lg border",
                      stat.tone === "success"
                        ? "border-success-border bg-success-soft text-success"
                        : stat.tone === "gold"
                          ? "border-warning-border bg-warning-soft text-warning"
                          : "border-border bg-blush/55 text-primary",
                    )}
                  >
                    <NavGlyph name={stat.icon} className="size-4" />
                  </span>
                </div>

                <div className="mt-4">
                  <p className="font-display text-display-md font-bold leading-none tabular-nums text-ink-heading">
                    {stat.value}
                  </p>
                  <p className="mt-1.5 font-mono text-[0.6875rem] text-ink-subtle">
                    {stat.caption}
                  </p>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Main Instructor Grid */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:items-start">
        {/* Recently Created or Updated Courses */}
        <Card className="min-w-0 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-display-sm font-bold text-ink-heading">
                Recently Updated Courses
              </h2>
              <p className="mt-0.5 text-caption text-ink-muted">
                Pick up editing or review enrollment status across your latest work.
              </p>
            </div>
            <Link
              href="/instructor/courses"
              className="inline-flex items-center gap-1 text-caption font-medium text-primary transition-colors hover:text-secondary"
            >
              <span>View all</span>
              <ArrowRightIcon className="size-3.5" />
            </Link>
          </div>

          {recentCourses.length === 0 ? (
            <div className="mt-5 flex flex-col items-center rounded-xl border border-dashed border-border bg-surface px-6 py-12 text-center">
              <span
                aria-hidden="true"
                className="mb-3 inline-flex size-11 items-center justify-center rounded-pill border border-border bg-blush/55 text-primary"
              >
                <NavGlyph name="courses" className="size-5" />
              </span>
              <h3 className="font-display text-[1.125rem] font-bold text-ink-heading">
                No courses created yet
              </h3>
              <p className="mt-1 max-w-sm text-body-sm text-ink-muted">
                Create your first course draft to start organizing modules,
                lessons, and assessments.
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
                <span>Create Your First Course</span>
              </Link>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-border-subtle">
              {recentCourses.map((course) => (
                <li
                  key={course.id}
                  className="flex flex-col gap-3 py-4 first:pt-2 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
                >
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
                      className="mt-1.5 block truncate font-display text-[1.125rem] font-bold text-ink-heading transition-colors hover:text-secondary"
                    >
                      {course.title}
                    </Link>

                    <p className="mt-1 font-mono text-[0.6875rem] text-ink-subtle">
                      {course.moduleCount}{" "}
                      {course.moduleCount === 1 ? "module" : "modules"} &middot;{" "}
                      {course.lessonCount}{" "}
                      {course.lessonCount === 1 ? "lesson" : "lessons"} &middot;{" "}
                      {course.enrollmentCount}{" "}
                      {course.enrollmentCount === 1 ? "enrollment" : "enrollments"}{" "}
                      &middot; Updated {formatShortDate(course.updatedAt)}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Link
                      href={`/instructor/courses/${course.id}`}
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                    >
                      Edit
                    </Link>
                    <Link
                      href={`/instructor/courses/${course.id}#curriculum`}
                      className={buttonVariants({ variant: "primary", size: "sm" })}
                    >
                      Curriculum
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Quick Actions & Teaching Snapshot */}
        <div className="flex min-w-0 flex-col gap-6">
          <Card className="p-5 sm:p-6">
            <h2 className="font-display text-display-sm font-bold text-ink-heading">
              Quick Actions
            </h2>
            <p className="mt-0.5 text-caption text-ink-muted">
              Jump directly into your core teaching workflows.
            </p>

            <ul className="mt-4 flex flex-col gap-2">
              {QUICK_ACTIONS.map((action) => (
                <li key={action.id}>
                  <Link
                    href={action.href}
                    className="group flex items-center gap-3 rounded-xl border border-border-subtle bg-surface px-3.5 py-3 transition-colors duration-[var(--duration-fast)] hover:border-border-strong hover:bg-blush/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <span
                      aria-hidden="true"
                      className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-elevated text-primary transition-colors group-hover:bg-blush/60"
                    >
                      <NavGlyph name={action.icon} className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-body-sm font-medium text-ink-heading group-hover:text-secondary">
                        {action.title}
                      </p>
                      <p className="truncate text-caption text-ink-muted">
                        {action.description}
                      </p>
                    </div>
                    <ArrowRightIcon className="size-3.5 shrink-0 text-ink-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>

          <Card variant="subtle" className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-display-sm font-bold text-ink-heading">
                Teaching Snapshot
              </h2>
              <Link
                href="/instructor/analytics"
                className="font-mono text-[0.6875rem] font-medium text-primary hover:text-secondary"
              >
                Analytics &rarr;
              </Link>
            </div>

            <dl className="mt-4 grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
              <div className="rounded-xl border border-border-subtle bg-surface-elevated p-3.5">
                <dt className="text-caption text-ink-muted">Unique Learners</dt>
                <dd className="mt-1 font-display text-display-sm font-bold tabular-nums text-ink-heading">
                  {stats.uniqueStudents}
                </dd>
              </div>
              <div className="rounded-xl border border-border-subtle bg-surface-elevated p-3.5">
                <dt className="text-caption text-ink-muted">Completions</dt>
                <dd className="mt-1 font-display text-display-sm font-bold tabular-nums text-ink-heading">
                  {stats.completedEnrollments}
                </dd>
              </div>
              <div className="rounded-xl border border-border-subtle bg-surface-elevated p-3.5">
                <dt className="text-caption text-ink-muted">Live Lessons</dt>
                <dd className="mt-1 font-display text-display-sm font-bold tabular-nums text-success">
                  {stats.publishedLessons}
                </dd>
              </div>
              <div className="rounded-xl border border-border-subtle bg-surface-elevated p-3.5">
                <dt className="text-caption text-ink-muted">Draft Lessons</dt>
                <dd className="mt-1 font-display text-display-sm font-bold tabular-nums text-warning">
                  {stats.draftLessons}
                </dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}
