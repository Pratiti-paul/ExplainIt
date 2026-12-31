import type { Metadata } from "next";
import Link from "next/link";
import { SectionHeading } from "@/components/common";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  Badge,
  buttonVariants,
  Card,
  CheckCircleIcon,
  NavGlyph,
} from "@/components/ui";
import { CourseCover } from "@/features/courses/components";
import { listUserEnrollments } from "@/features/courses/enrollment-service";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "My Learning",
  description: "Resume your enrolled courses and track your lesson progress.",
};

export const dynamic = "force-dynamic";

export default async function MyLearningPage() {
  const user = await requireAuthenticatedUser("/my-learning");
  const { items, hasLoadError } = await listUserEnrollments(user.id);

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-4 border-b border-border-subtle pb-6 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading
          as="h1"
          eyebrow={`Student Space · @${user.username}`}
          title="My Learning"
          description="Pick up where you left off across all courses you are enrolled in."
        />
        <Link
          href="/courses"
          className={buttonVariants({
            variant: "outline",
            size: "sm",
            className: "shrink-0 self-start sm:self-auto",
          })}
        >
          Explore Courses
        </Link>
      </div>

      {hasLoadError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-error-border bg-error-soft px-4 py-4 text-body-sm text-error"
        >
          <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
          <p>Unable to load your enrolled courses right now. Please refresh.</p>
        </div>
      ) : items.length === 0 ? (
        <Card className="flex flex-col items-center px-6 py-14 text-center">
          <span
            aria-hidden="true"
            className="mb-4 inline-flex size-12 items-center justify-center rounded-pill border border-warning-border bg-warning-soft text-warning"
          >
            <NavGlyph name="courses" className="size-5" />
          </span>
          <h2 className="font-display text-display-sm font-bold text-ink-heading">
            No enrolled courses yet
          </h2>
          <p className="mt-1.5 max-w-md text-body-sm text-ink-muted">
            Enroll in any published course to unlock the lesson reader, track
            completed lessons, and resume seamlessly.
          </p>
          <Link
            href="/courses"
            className={buttonVariants({
              variant: "primary",
              size: "sm",
              className: "mt-5",
            })}
          >
            <span>Explore Courses</span>
            <ArrowRightIcon className="size-3.5" />
          </Link>
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => {
            const continueHref = item.resumeLessonId
              ? `/courses/${item.slug}/learn/${item.resumeLessonId}`
              : `/courses/${item.slug}`;
            const statusLabel = item.progress.isComplete
              ? "Completed"
              : item.progress.completedCount > 0
                ? "In Progress"
                : "Enrolled";

            return (
              <Card
                key={item.enrollmentId}
                className="flex h-full flex-col overflow-hidden transition-all duration-[var(--duration-fast)] hover:border-border-strong hover:shadow-card-hover"
              >
                <Link href={continueHref} className="block">
                  <CourseCover
                    tone={item.coverTone}
                    code={item.coverCode}
                    title={item.title}
                    thumbnail={item.thumbnail}
                  />
                </Link>

                <div className="flex flex-1 flex-col gap-3 p-5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge
                      variant={item.progress.isComplete ? "success" : "blush"}
                      className="font-mono"
                    >
                      {item.progress.isComplete ? (
                        <CheckCircleIcon className="size-3" />
                      ) : null}
                      {statusLabel}
                    </Badge>
                    <Badge variant="default" className="font-mono">
                      {item.difficulty}
                    </Badge>
                  </div>

                  <div>
                    <h2 className="font-display text-[1.25rem] font-bold leading-snug text-ink-heading">
                      <Link
                        href={continueHref}
                        className="transition-colors hover:text-secondary"
                      >
                        {item.title}
                      </Link>
                    </h2>
                    <p className="mt-1 line-clamp-2 text-body-sm text-ink-muted">
                      {item.shortDescription}
                    </p>
                  </div>

                  <p className="text-caption text-ink-subtle">
                    {item.instructor.name} &middot;{" "}
                    <span className="font-mono">@{item.instructor.username}</span>
                  </p>

                  <div className="mt-auto pt-2">
                    <div className="flex items-center justify-between text-caption">
                      <span className="font-mono text-ink-muted">
                        {item.progress.completedCount} /{" "}
                        {item.progress.totalPublishedCount} lessons
                      </span>
                      <span className="font-mono font-medium text-primary">
                        {item.progress.percentage}%
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-valuenow={item.progress.percentage}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${item.title} progress`}
                      className="mt-1.5 h-2 w-full overflow-hidden rounded-pill bg-border-subtle"
                    >
                      <div
                        style={{ width: `${item.progress.percentage}%` }}
                        className="h-full rounded-pill bg-primary transition-all duration-[var(--duration-normal)]"
                      />
                    </div>

                    <Link
                      href={continueHref}
                      className={buttonVariants({
                        variant: "primary",
                        size: "sm",
                        className: "mt-4 w-full justify-center",
                      })}
                    >
                      <span>
                        {item.progress.isComplete
                          ? "Review Course"
                          : item.progress.completedCount > 0
                            ? "Continue Learning"
                            : "Start Learning"}
                      </span>
                      <ArrowRightIcon className="size-3.5" />
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
