"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MarkdownContent } from "@/components/common";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  Badge,
  Button,
  buttonVariants,
  CheckCircleIcon,
  CloseIcon,
  MenuIcon,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { setLessonCompletionAction } from "../enrollment-actions";
import type { LessonReaderCurriculumModule } from "../enrollment-service";
import type { AdjacentLessonLink, CourseProgressSummary } from "../enrollment-utils";
import type { CourseLessonType } from "../types";

const LESSON_TYPE_LABEL: Record<CourseLessonType, string> = {
  reading: "Reading",
  exercise: "Exercise",
  project: "Project",
  quiz: "Quiz",
};

export interface LessonReaderProps {
  course: {
    id: string;
    slug: string;
    title: string;
    instructorName: string;
    instructorUsername: string;
  };
  lesson: {
    id: string;
    title: string;
    description: string | null;
    content: string | null;
    lessonType: CourseLessonType;
    durationMinutes: number;
    position: number;
    moduleTitle: string;
    isCompleted: boolean;
  };
  modules: LessonReaderCurriculumModule[];
  initialProgress: CourseProgressSummary;
  previousLesson: AdjacentLessonLink | null;
  nextLesson: AdjacentLessonLink | null;
}

export function LessonReader({
  course,
  lesson,
  modules,
  initialProgress,
  previousLesson,
  nextLesson,
}: LessonReaderProps) {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isCompleted, setIsCompleted] = useState(lesson.isCompleted);
  const [progress, setProgress] = useState(initialProgress);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleToggleComplete() {
    if (busy) return;
    setBusy(true);
    setError(null);

    const nextCompleted = !isCompleted;
    try {
      const result = await setLessonCompletionAction({
        lessonId: lesson.id,
        completed: nextCompleted,
      });
      if (!result.ok || !result.data) {
        setError(result.error ?? "Unable to update lesson status.");
        return;
      }
      setIsCompleted(result.data.completed);
      setProgress(result.data.progress);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Top reader bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            aria-label={sidebarOpen ? "Hide curriculum" : "Show curriculum"}
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen((open) => !open)}
            className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border bg-surface-elevated text-ink-muted hover:border-border-strong hover:text-primary lg:hidden"
          >
            {sidebarOpen ? (
              <CloseIcon className="size-4" />
            ) : (
              <MenuIcon className="size-4" />
            )}
          </button>

          <div className="min-w-0">
            <Link
              href={`/courses/${course.slug}`}
              className="text-caption font-medium text-primary transition-colors hover:text-secondary"
            >
              &larr; {course.title}
            </Link>
            <p className="truncate font-mono text-[0.6875rem] text-ink-subtle">
              {lesson.moduleTitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 sm:flex">
            <div
              role="progressbar"
              aria-valuenow={progress.percentage}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Course progress"
              className="h-1.5 w-24 overflow-hidden rounded-pill bg-border-subtle"
            >
              <div
                style={{ width: `${progress.percentage}%` }}
                className="h-full rounded-pill bg-primary transition-all duration-[var(--duration-normal)]"
              />
            </div>
            <span className="font-mono text-[0.6875rem] text-ink-muted">
              {progress.completedCount}/{progress.totalPublishedCount} ({progress.percentage}%)
            </span>
          </div>

          <Link
            href="/my-learning"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            My Learning
          </Link>
        </div>
      </header>

      {/* Main split layout: curriculum sidebar + comfortable reading column */}
      <div className="grid gap-6 lg:grid-cols-[19rem_1fr] lg:items-start">
        <aside
          aria-label="Course curriculum"
          className={cn(
            "rounded-2xl border border-border bg-surface-elevated p-4 lg:sticky lg:top-24 lg:block",
            sidebarOpen ? "block" : "hidden",
          )}
        >
          <div className="mb-3 flex items-center justify-between border-b border-border-subtle pb-3">
            <h2 className="font-display text-[1.0625rem] font-bold text-ink-heading">
              Curriculum
            </h2>
            <span className="font-mono text-[0.6875rem] text-ink-subtle">
              {progress.percentage}% done
            </span>
          </div>

          <div className="flex max-h-[calc(100dvh-14rem)] flex-col gap-4 overflow-y-auto pe-1">
            {modules.map((mod) => (
              <div key={mod.id} className="flex flex-col gap-1.5">
                <p className="px-2 font-mono text-[0.6875rem] font-medium uppercase tracking-[0.04em] text-ink-subtle">
                  {mod.title}
                </p>
                <ul className="flex flex-col gap-0.5">
                  {mod.lessons.map((item) => {
                    const isActive = item.id === lesson.id;
                    const done =
                      item.id === lesson.id ? isCompleted : item.isCompleted;

                    return (
                      <li key={item.id}>
                        <Link
                          href={`/courses/${course.slug}/learn/${item.id}`}
                          onClick={() => setSidebarOpen(false)}
                          aria-current={isActive ? "page" : undefined}
                          className={cn(
                            "flex items-start gap-2 rounded-lg px-2.5 py-2 text-caption transition-colors",
                            isActive
                              ? "bg-blush/70 font-medium text-primary"
                              : "text-ink-muted hover:bg-surface hover:text-primary",
                          )}
                        >
                          {done ? (
                            <CheckCircleIcon className="mt-0.5 size-3.5 shrink-0 text-success" />
                          ) : (
                            <span
                              aria-hidden="true"
                              className="mt-1 inline-block size-3 shrink-0 rounded-pill border border-border-strong/70"
                            />
                          )}
                          <span className="min-w-0 flex-1 leading-snug">
                            {item.title}
                          </span>
                          <span className="shrink-0 font-mono text-[0.625rem] text-ink-subtle">
                            {item.durationMinutes}m
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </aside>

        {/* Lesson Reading Surface */}
        <article className="min-w-0 rounded-2xl border border-border bg-surface-elevated p-5 shadow-card sm:p-8 lg:p-10">
          <div className="mx-auto max-w-[46rem]">
            <div className="border-b border-border-subtle pb-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="blush" className="font-mono">
                  {LESSON_TYPE_LABEL[lesson.lessonType]}
                </Badge>
                <span className="font-mono text-[0.6875rem] text-ink-subtle">
                  {lesson.durationMinutes} min
                </span>
                {isCompleted ? (
                  <Badge variant="success" className="font-mono">
                    <CheckCircleIcon className="size-3" />
                    Completed
                  </Badge>
                ) : null}
              </div>

              <h1 className="mt-3 font-display text-display-lg font-bold leading-tight text-ink-heading">
                {lesson.title}
              </h1>

              {lesson.description ? (
                <p className="mt-2.5 text-body leading-relaxed text-ink-muted">
                  {lesson.description}
                </p>
              ) : null}
            </div>

            <div className="py-7">
              {lesson.content && lesson.content.trim().length > 0 ? (
                <MarkdownContent content={lesson.content} />
              ) : (
                <p className="rounded-xl border border-dashed border-border bg-surface px-5 py-10 text-center text-body-sm text-ink-muted">
                  Detailed lesson notes have not been added yet.
                </p>
              )}
            </div>

            {error ? (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2 rounded-lg border border-error-border bg-error-soft px-3.5 py-2.5 text-caption text-error"
              >
                <AlertCircleIcon className="mt-0.5 size-3.5 shrink-0" />
                <p>{error}</p>
              </div>
            ) : null}

            {/* Completion action & Prev/Next footer */}
            <footer className="flex flex-col gap-4 border-t border-border-subtle pt-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-caption text-ink-muted">
                  {isCompleted
                    ? "Great work — this lesson counts toward your course progress."
                    : "Finished reading and trying the exercises?"}
                </p>

                <Button
                  type="button"
                  variant={isCompleted ? "outline" : "primary"}
                  size="md"
                  disabled={busy}
                  onClick={handleToggleComplete}
                  className="cursor-pointer"
                >
                  <CheckCircleIcon
                    className={cn("size-4", isCompleted ? "text-success" : "")}
                  />
                  <span>
                    {busy
                      ? "Saving..."
                      : isCompleted
                        ? "Completed"
                        : "Mark as Complete"}
                  </span>
                </Button>
              </div>

              <nav
                aria-label="Lesson navigation"
                className="flex flex-col gap-2.5 border-t border-border-subtle pt-4 sm:flex-row sm:items-center sm:justify-between"
              >
                {previousLesson ? (
                  <Link
                    href={`/courses/${course.slug}/learn/${previousLesson.id}`}
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                      className: "min-w-0 max-w-full justify-start sm:max-w-[48%]",
                    })}
                  >
                    <span className="truncate">&larr; {previousLesson.title}</span>
                  </Link>
                ) : (
                  <span />
                )}

                {nextLesson ? (
                  <Link
                    href={`/courses/${course.slug}/learn/${nextLesson.id}`}
                    className={buttonVariants({
                      variant: "primary",
                      size: "sm",
                      className: "min-w-0 max-w-full justify-end sm:max-w-[48%]",
                    })}
                  >
                    <span className="truncate">{nextLesson.title}</span>
                    <ArrowRightIcon className="size-3.5 shrink-0" />
                  </Link>
                ) : (
                  <Link
                    href="/my-learning"
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                      className: "min-w-0 max-w-full justify-end sm:max-w-[48%]",
                    })}
                  >
                    <span className="truncate">Back to My Learning</span>
                    <ArrowRightIcon className="size-3.5 shrink-0" />
                  </Link>
                )}
              </nav>
            </footer>
          </div>
        </article>
      </div>
    </div>
  );
}
