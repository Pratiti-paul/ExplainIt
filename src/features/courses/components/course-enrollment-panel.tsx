"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  Badge,
  Button,
  buttonVariants,
  Card,
  CheckCircleIcon,
  NavGlyph,
} from "@/components/ui";
import { enrollInCourseAction } from "../enrollment-actions";
import type { CourseProgressSummary } from "../enrollment-utils";

export interface CourseEnrollmentPanelProps {
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  difficulty: string;
  durationLabel: string;
  lessonCount: number;
  isEnrolled: boolean;
  isInstructor: boolean;
  canManageCourse?: boolean;
  progress: CourseProgressSummary;
  resumeLessonId: string | null;
}

export function CourseEnrollmentPanel({
  courseId,
  courseSlug,
  courseTitle,
  difficulty,
  durationLabel,
  lessonCount,
  isEnrolled: initialEnrolled,
  isInstructor,
  canManageCourse = false,
  progress,
  resumeLessonId: initialResumeLessonId,
}: CourseEnrollmentPanelProps) {
  const router = useRouter();
  const [isEnrolled, setIsEnrolled] = useState(initialEnrolled);
  const [resumeLessonId, setResumeLessonId] = useState(initialResumeLessonId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleEnroll() {
    if (busy || isEnrolled || isInstructor) return;
    setBusy(true);
    setError(null);

    try {
      const result = await enrollInCourseAction({ courseId });
      if (!result.ok) {
        setError(result.error ?? "Unable to enroll right now.");
        return;
      }

      setIsEnrolled(true);
      if (result.data?.resumeLessonId) {
        setResumeLessonId(result.data.resumeLessonId);
      }
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const continueHref = resumeLessonId
    ? `/courses/${courseSlug}/learn/${resumeLessonId}`
    : null;

  return (
    <div className="flex flex-col gap-4">
      <Card className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[0.6875rem] uppercase tracking-[0.06em] text-secondary">
            Self-paced course
          </span>
          {isEnrolled ? (
            <Badge variant="success" className="font-mono">
              <CheckCircleIcon className="size-3" />
              Enrolled
            </Badge>
          ) : isInstructor ? (
            <Badge variant="blush" className="font-mono">
              Your Course
            </Badge>
          ) : null}
        </div>

        <h2 className="mt-2 font-display text-display-sm font-bold text-ink-heading">
          {isEnrolled
            ? progress.isComplete
              ? "Course completed"
              : "Keep learning"
            : isInstructor
              ? "Instructor view"
              : "Ready to begin?"}
        </h2>
        <p className="mt-1.5 text-body-sm text-ink-muted">
          {isEnrolled
            ? `You're enrolled in ${courseTitle}. Pick up right where you left off.`
            : isInstructor
              ? "You are the instructor of this course, so student self-enrollment is disabled."
              : `Follow ${courseTitle} step by step with structured readings, exercises, and applied checks.`}
        </p>

        <dl className="mt-4 divide-y divide-border-subtle border-y border-border-subtle text-body-sm">
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-ink-muted">Level</dt>
            <dd className="font-medium text-ink-heading">{difficulty}</dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-ink-muted">Published lessons</dt>
            <dd className="font-mono text-ink-heading">{lessonCount}</dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-ink-muted">Duration</dt>
            <dd className="font-mono text-ink-heading">{durationLabel}</dd>
          </div>
        </dl>

        {error ? (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-lg border border-error-border bg-error-soft px-3 py-2.5 text-caption text-error"
          >
            <AlertCircleIcon className="mt-0.5 size-3.5 shrink-0" />
            <p>{error}</p>
          </div>
        ) : null}

        <div className="mt-5 flex flex-col gap-2">
          {isEnrolled ? (
            continueHref ? (
              <Link
                href={continueHref}
                className={buttonVariants({
                  variant: "primary",
                  size: "md",
                  className: "w-full justify-center",
                })}
              >
                <span>
                  {progress.completedCount > 0
                    ? "Continue Learning"
                    : "Start Learning"}
                </span>
                <ArrowRightIcon className="size-4" />
              </Link>
            ) : (
              <p className="rounded-lg border border-border bg-surface px-3 py-2.5 text-center text-caption text-ink-muted">
                No published lessons are available yet.
              </p>
            )
          ) : isInstructor ? (
            canManageCourse ? (
              <Link
                href={`/instructor/courses/${courseId}`}
                className={buttonVariants({
                  variant: "outline",
                  size: "md",
                  className: "w-full justify-center",
                })}
              >
                Manage Course
              </Link>
            ) : null
          ) : (
            <Button
              type="button"
              variant="primary"
              size="md"
              disabled={busy}
              onClick={handleEnroll}
              className="w-full cursor-pointer"
            >
              {busy ? "Enrolling..." : "Enroll in Course"}
            </Button>
          )}
        </div>
      </Card>

      <Card variant="subtle" className="p-5">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-sm border border-border bg-surface-elevated text-primary"
          >
            <NavGlyph name="courses" className="size-4" />
          </span>
          <h3 className="font-display text-[1.0625rem] font-bold text-ink-heading">
            Course Progress
          </h3>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between text-caption">
            <span className="text-ink-muted">
              {isEnrolled
                ? progress.isComplete
                  ? "Completed"
                  : `${progress.percentage}% complete`
                : "Not enrolled yet"}
            </span>
            <span className="font-mono text-ink-subtle">
              {progress.completedCount} / {lessonCount}
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={isEnrolled ? progress.percentage : 0}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Course completion progress"
            className="mt-2 h-2 w-full overflow-hidden rounded-pill bg-border-subtle"
          >
            <div
              style={{ width: `${isEnrolled ? progress.percentage : 0}%` }}
              className="h-full rounded-pill bg-primary transition-all duration-[var(--duration-normal)]"
            />
          </div>
          <p className="mt-3 text-caption leading-relaxed text-ink-muted">
            {isEnrolled
              ? progress.isComplete
                ? "You have completed every published lesson in this course."
                : "Mark lessons complete as you learn to track your progress."
              : "Enroll to track your completed lessons and resume where you left off."}
          </p>
        </div>
      </Card>
    </div>
  );
}
