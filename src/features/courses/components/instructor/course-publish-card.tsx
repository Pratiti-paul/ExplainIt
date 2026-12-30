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
} from "@/components/ui";
import {
  publishCourseAction,
  unpublishCourseAction,
} from "../../instructor-actions";
import type { PublishValidationResult } from "../../instructor-validation";

export interface CoursePublishCardProps {
  courseId: string;
  slug: string;
  isPublished: boolean;
  publishStatus: PublishValidationResult;
}

export function CoursePublishCard({
  courseId,
  slug,
  isPublished,
  publishStatus,
}: CoursePublishCardProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handlePublish() {
    if (busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);

    try {
      const result = await publishCourseAction({ courseId });
      if (!result.ok) {
        setError(result.error ?? "Unable to publish course.");
        return;
      }

      const draftCount = result.data?.draftLessons ?? 0;
      setNotice(
        draftCount > 0
          ? `Course published. ${draftCount} draft ${draftCount === 1 ? "lesson remains" : "lessons remain"} hidden until published individually.`
          : "Course is now live and visible in Explore Courses.",
      );
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleUnpublish() {
    if (busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);

    try {
      const result = await unpublishCourseAction({ courseId });
      if (!result.ok) {
        setError(result.error ?? "Unable to unpublish course.");
        return;
      }

      setNotice("Course moved back to draft and removed from public discovery.");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="flex flex-col gap-4 p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-display-sm font-bold text-ink-heading">
          Publishing
        </h2>
        <Badge
          variant={isPublished ? "success" : "outline"}
          className={
            isPublished
              ? "font-mono"
              : "border-warning-border bg-warning-soft font-mono text-warning"
          }
        >
          {isPublished ? "Published" : "Draft"}
        </Badge>
      </div>

      <dl className="divide-y divide-border-subtle border-y border-border-subtle text-body-sm">
        <div className="flex items-center justify-between py-2">
          <dt className="text-ink-muted">Modules</dt>
          <dd className="font-mono text-ink-heading">
            {publishStatus.totalModules}
          </dd>
        </div>
        <div className="flex items-center justify-between py-2">
          <dt className="text-ink-muted">Total lessons</dt>
          <dd className="font-mono text-ink-heading">
            {publishStatus.totalLessons}
          </dd>
        </div>
        <div className="flex items-center justify-between py-2">
          <dt className="text-ink-muted">Published lessons</dt>
          <dd className="font-mono text-success">
            {publishStatus.publishedLessons}
          </dd>
        </div>
        <div className="flex items-center justify-between py-2">
          <dt className="text-ink-muted">Draft lessons (hidden)</dt>
          <dd className="font-mono text-warning">
            {publishStatus.draftLessons}
          </dd>
        </div>
      </dl>

      {!isPublished && !publishStatus.ready ? (
        <div className="rounded-lg border border-warning-border bg-warning-soft/60 p-3.5 text-caption text-ink">
          <p className="font-medium text-warning">Before publishing:</p>
          <ul className="ms-4 mt-1.5 list-disc space-y-1 text-ink-muted">
            {publishStatus.errors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {publishStatus.draftLessons > 0 ? (
        <p className="text-caption leading-relaxed text-ink-muted">
          Publishing a course does <strong>not</strong> automatically publish
          draft lessons. Toggle each lesson to Published when it is ready for
          learners.
        </p>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-error-border bg-error-soft px-3 py-2.5 text-caption text-error"
        >
          <AlertCircleIcon className="mt-0.5 size-3.5 shrink-0" />
          <p>{error}</p>
        </div>
      ) : null}

      {notice ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-start gap-2 rounded-lg border border-success-border bg-success-soft px-3 py-2.5 text-caption text-success"
        >
          <CheckCircleIcon className="mt-0.5 size-3.5 shrink-0" />
          <p>{notice}</p>
        </div>
      ) : null}

      <div className="flex flex-col gap-2">
        {isPublished ? (
          <>
            <Link
              href={`/courses/${slug}`}
              className={buttonVariants({
                variant: "outline",
                size: "sm",
                className: "w-full justify-center",
              })}
            >
              <span>View Live Course</span>
              <ArrowRightIcon className="size-3.5" />
            </Link>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={handleUnpublish}
              className="w-full cursor-pointer"
            >
              {busy ? "Updating..." : "Unpublish Course"}
            </Button>
          </>
        ) : (
          <Button
            type="button"
            variant="primary"
            size="md"
            disabled={busy || !publishStatus.ready}
            onClick={handlePublish}
            className="w-full cursor-pointer"
          >
            {busy ? "Publishing..." : "Publish Course"}
          </Button>
        )}
      </div>
    </Card>
  );
}
