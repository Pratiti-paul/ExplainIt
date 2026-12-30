"use client";

import { useState } from "react";
import { Badge, Button, Card, CheckCircleIcon, NavGlyph } from "@/components/ui";

export interface CourseEnrollmentPanelProps {
  courseTitle: string;
  difficulty: string;
  durationLabel: string;
  lessonCount: number;
}

export function CourseEnrollmentPanel({
  courseTitle,
  difficulty,
  durationLabel,
  lessonCount,
}: CourseEnrollmentPanelProps) {
  const [previewNoticeOpen, setPreviewNoticeOpen] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <Card className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[0.6875rem] uppercase tracking-[0.06em] text-secondary">
            Self-paced course
          </span>
          <Badge variant="blush" className="font-mono">
            Preview
          </Badge>
        </div>

        <h2 className="mt-2 font-display text-display-sm font-bold text-ink-heading">
          Ready to begin?
        </h2>
        <p className="mt-1.5 text-body-sm text-ink-muted">
          Follow {courseTitle} step by step with structured readings, exercises,
          and applied checks.
        </p>

        <dl className="mt-4 divide-y divide-border-subtle border-y border-border-subtle text-body-sm">
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-ink-muted">Level</dt>
            <dd className="font-medium text-ink-heading">{difficulty}</dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-ink-muted">Lessons</dt>
            <dd className="font-mono text-ink-heading">{lessonCount}</dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-ink-muted">Duration</dt>
            <dd className="font-mono text-ink-heading">{durationLabel}</dd>
          </div>
        </dl>

        <Button
          type="button"
          variant="primary"
          size="md"
          onClick={() => setPreviewNoticeOpen(true)}
          className="mt-5 w-full cursor-pointer"
        >
          Enroll in Course
        </Button>

        {previewNoticeOpen ? (
          <p
            role="status"
            aria-live="polite"
            className="mt-3 flex items-start gap-2 rounded-md border border-border bg-blush/35 px-3 py-2.5 text-caption leading-relaxed text-primary"
          >
            <CheckCircleIcon className="mt-0.5 size-3.5 shrink-0" />
            <span>
              Enrolment is preview-only in this phase. Saved enrolments and
              lesson completion will be connected in a future update.
            </span>
          </p>
        ) : (
          <p className="mt-2.5 text-center font-mono text-[0.6875rem] text-ink-subtle">
            UI preview &middot; no enrolment saved yet
          </p>
        )}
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
            <span className="text-ink-muted">Not enrolled yet</span>
            <span className="font-mono text-ink-subtle">0 / {lessonCount}</span>
          </div>
          <div
            aria-hidden="true"
            className="mt-2 h-2 w-full overflow-hidden rounded-pill bg-border-subtle"
          >
            <div className="h-full w-0 rounded-pill bg-primary" />
          </div>
          <p className="mt-3 text-caption leading-relaxed text-ink-muted">
            Once enrolment is enabled, your completed lessons and milestones will
            appear here.
          </p>
        </div>
      </Card>
    </div>
  );
}
