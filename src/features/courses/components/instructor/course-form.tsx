"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AlertCircleIcon, Button, Card, CheckCircleIcon, Input } from "@/components/ui";
import {
  createCourseAction,
  updateCourseAction,
} from "../../instructor-actions";
import {
  INSTRUCTOR_COURSE_CATEGORIES,
  INSTRUCTOR_COURSE_DIFFICULTIES,
} from "../../instructor-validation";
import type { CourseDifficultyDb } from "../../types";

const DIFFICULTY_LABEL: Record<CourseDifficultyDb, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
};

export interface CourseFormProps {
  mode: "create" | "edit";
  courseId?: string;
  initialValues?: {
    title: string;
    shortDescription: string;
    description: string;
    category: string;
    difficulty: CourseDifficultyDb;
    estimatedDuration: string;
    thumbnail: string | null;
  };
}

export function CourseForm({ mode, courseId, initialValues }: CourseFormProps) {
  const router = useRouter();
  const [title, setTitle] = useState(initialValues?.title ?? "");
  const [shortDescription, setShortDescription] = useState(
    initialValues?.shortDescription ?? "",
  );
  const [description, setDescription] = useState(
    initialValues?.description ?? "",
  );
  const [category, setCategory] = useState(
    initialValues?.category ?? INSTRUCTOR_COURSE_CATEGORIES[0],
  );
  const [difficulty, setDifficulty] = useState<CourseDifficultyDb>(
    initialValues?.difficulty ?? "BEGINNER",
  );
  const [estimatedDuration, setEstimatedDuration] = useState(
    initialValues?.estimatedDuration ?? "",
  );
  const [thumbnail, setThumbnail] = useState(initialValues?.thumbnail ?? "");

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setFormError(null);
    setFieldErrors({});
    setSavedNotice(null);

    try {
      const payload = {
        title,
        shortDescription,
        description,
        category,
        difficulty,
        estimatedDuration,
        thumbnail,
      };

      const result =
        mode === "create"
          ? await createCourseAction(payload)
          : await updateCourseAction({ ...payload, courseId });

      if (!result.ok) {
        setFormError(result.error ?? "Unable to save course.");
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }

      if (mode === "create" && result.data) {
        router.push(`/instructor/courses/${result.data.id}`);
        router.refresh();
        return;
      }

      setSavedNotice("Course details saved.");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="p-5 sm:p-7">
      <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-error-border bg-error-soft px-4 py-3 text-body-sm text-error"
          >
            <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
            <p>{formError}</p>
          </div>
        ) : null}

        {savedNotice ? (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 rounded-lg border border-success-border bg-success-soft px-4 py-3 text-body-sm text-success"
          >
            <CheckCircleIcon className="size-4 shrink-0" />
            <p>{savedNotice}</p>
          </div>
        ) : null}

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="course-title"
            className="text-body-sm font-medium text-ink-heading"
          >
            Course title
          </label>
          <Input
            id="course-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. Introduction to Graph Theory"
            disabled={submitting}
            required
          />
          {fieldErrors.title ? (
            <p className="text-caption text-error">{fieldErrors.title}</p>
          ) : (
            <p className="text-caption text-ink-subtle">
              A URL-safe slug is generated automatically when creating a course.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="course-short-desc"
            className="text-body-sm font-medium text-ink-heading"
          >
            Short description
          </label>
          <textarea
            id="course-short-desc"
            rows={2}
            value={shortDescription}
            onChange={(event) => setShortDescription(event.target.value)}
            placeholder="A concise summary shown on course cards and search results."
            disabled={submitting}
            className="w-full rounded-sm border border-border bg-surface-elevated px-3.5 py-2.5 text-body-sm text-ink placeholder:text-ink-subtle/75 focus-visible:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
          />
          {fieldErrors.shortDescription ? (
            <p className="text-caption text-error">
              {fieldErrors.shortDescription}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="course-full-desc"
            className="text-body-sm font-medium text-ink-heading"
          >
            Full description
          </label>
          <textarea
            id="course-full-desc"
            rows={5}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Explain what learners will build, prerequisites, and why this course matters."
            disabled={submitting}
            className="w-full rounded-sm border border-border bg-surface-elevated px-3.5 py-2.5 text-body-sm leading-relaxed text-ink placeholder:text-ink-subtle/75 focus-visible:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
          />
          {fieldErrors.description ? (
            <p className="text-caption text-error">{fieldErrors.description}</p>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="course-category"
              className="text-body-sm font-medium text-ink-heading"
            >
              Category
            </label>
            <select
              id="course-category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              disabled={submitting}
              className="min-h-11 rounded-sm border border-border bg-surface-elevated px-3 py-2 text-body-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
            >
              {INSTRUCTOR_COURSE_CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            {fieldErrors.category ? (
              <p className="text-caption text-error">{fieldErrors.category}</p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="course-difficulty"
              className="text-body-sm font-medium text-ink-heading"
            >
              Difficulty
            </label>
            <select
              id="course-difficulty"
              value={difficulty}
              onChange={(event) =>
                setDifficulty(event.target.value as CourseDifficultyDb)
              }
              disabled={submitting}
              className="min-h-11 rounded-sm border border-border bg-surface-elevated px-3 py-2 text-body-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
            >
              {INSTRUCTOR_COURSE_DIFFICULTIES.map((item) => (
                <option key={item} value={item}>
                  {DIFFICULTY_LABEL[item]}
                </option>
              ))}
            </select>
            {fieldErrors.difficulty ? (
              <p className="text-caption text-error">{fieldErrors.difficulty}</p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="course-duration"
              className="text-body-sm font-medium text-ink-heading"
            >
              Estimated duration
            </label>
            <Input
              id="course-duration"
              value={estimatedDuration}
              onChange={(event) => setEstimatedDuration(event.target.value)}
              placeholder="e.g. 12 hours"
              disabled={submitting}
              required
            />
            {fieldErrors.estimatedDuration ? (
              <p className="text-caption text-error">
                {fieldErrors.estimatedDuration}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="course-thumbnail"
            className="text-body-sm font-medium text-ink-heading"
          >
            Thumbnail URL{" "}
            <span className="font-normal text-ink-subtle">(optional)</span>
          </label>
          <Input
            id="course-thumbnail"
            value={thumbnail}
            onChange={(event) => setThumbnail(event.target.value)}
            placeholder="https://... or /images/cover.png"
            disabled={submitting}
          />
          {fieldErrors.thumbnail ? (
            <p className="text-caption text-error">{fieldErrors.thumbnail}</p>
          ) : (
            <p className="text-caption text-ink-subtle">
              Leave blank to use ExplainIt&apos;s generated Editorial Scholar
              cover artwork.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border-subtle pt-4">
          {mode === "create" ? (
            <Link
              href="/instructor/courses"
              className="inline-flex min-h-10 items-center rounded-sm border border-border px-4 text-body-sm font-medium text-ink-muted transition-colors hover:bg-surface-subtle hover:text-primary"
            >
              Cancel
            </Link>
          ) : null}
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={submitting}
            className="cursor-pointer"
          >
            {submitting
              ? "Saving..."
              : mode === "create"
                ? "Save as Draft"
                : "Save Changes"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
