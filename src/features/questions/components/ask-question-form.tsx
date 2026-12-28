"use client";

import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import {
  useId,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  AlertCircleIcon,
  Button,
  buttonVariants,
  Card,
  CloseIcon,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { createQuestionAction } from "../actions";
import type { QuestionFieldErrors } from "../service";
import {
  createQuestionSchema,
  QUESTION_MAX_TAGS,
  validateSingleTag,
} from "../validation";

export function AskQuestionForm() {
  const contentId = useId();
  const contentErrorId = `${contentId}-error`;
  const tagsId = useId();
  const tagsHintId = `${tagsId}-hint`;
  const tagsErrorId = `${tagsId}-error`;

  const [content, setContent] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagError, setTagError] = useState<string | undefined>();
  const [fieldErrors, setFieldErrors] = useState<QuestionFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function addTag(raw: string) {
    const check = validateSingleTag(raw, tags);
    if (!check.valid) {
      setTagError(check.error);
      return;
    }

    setTags((current) => [...current, check.tag]);
    setTagInput("");
    setTagError(undefined);
    setFieldErrors((current) => ({ ...current, tags: undefined }));
  }

  function removeTag(tagToRemove: string) {
    setTags((current) => current.filter((tag) => tag !== tagToRemove));
    setTagError(undefined);
    setFieldErrors((current) => ({ ...current, tags: undefined }));
  }

  function handleTagKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      if (tagInput.trim().length > 0) {
        addTag(tagInput);
      }
      return;
    }

    if (event.key === "Backspace" && tagInput.length === 0 && tags.length > 0) {
      setTags((current) => current.slice(0, -1));
      setTagError(undefined);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setFormError(null);
    setTagError(undefined);
    setFieldErrors({});

    let finalTags = tags;
    if (tagInput.trim().length > 0) {
      const pendingCheck = validateSingleTag(tagInput, tags);
      if (!pendingCheck.valid) {
        setTagError(pendingCheck.error);
        setFormError("Please review the highlighted fields and try again.");
        return;
      }
      finalTags = [...tags, pendingCheck.tag];
      setTags(finalTags);
      setTagInput("");
    }

    const parsed = createQuestionSchema.safeParse({
      content,
      tags: finalTags,
    });

    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors);
      setFormError("Please review the highlighted fields and try again.");
      return;
    }

    setSubmitting(true);

    try {
      const result = await createQuestionAction(parsed.data);
      if (result && !result.success) {
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        setFormError(result.message);
        setSubmitting(false);
      }
    } catch (error) {
      unstable_rethrow(error);
      setFormError(
        "Unable to publish your question right now. Please try again.",
      );
      setSubmitting(false);
    }
  }

  const displayedTagError = tagError ?? fieldErrors.tags?.[0];

  return (
    <Card variant="elevated" className="p-6 sm:p-8">
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-md border border-error-border bg-error-soft px-3.5 py-3 text-body-sm text-error"
          >
            <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
            <p className="leading-snug">{formError}</p>
          </div>
        ) : null}

        {/* A. Single question input */}
        <div className="flex flex-col gap-2">
          <label
            htmlFor={contentId}
            className="font-display text-display-sm font-bold text-ink-heading"
          >
            What is your question?
          </label>
          <textarea
            id={contentId}
            name="content"
            required
            rows={10}
            placeholder="Write your question here..."
            aria-invalid={fieldErrors.content ? true : undefined}
            aria-describedby={
              fieldErrors.content ? contentErrorId : undefined
            }
            value={content}
            onChange={(event) => {
              setContent(event.target.value);
              if (fieldErrors.content) {
                setFieldErrors((current) => ({
                  ...current,
                  content: undefined,
                }));
              }
            }}
            className={cn(
              "min-h-60 w-full resize-y rounded-md border bg-surface-elevated px-4 py-3 text-body leading-relaxed text-ink placeholder:text-ink-subtle/80 transition-colors duration-[var(--duration-fast)] ease-[var(--ease-editorial)] focus-visible:border-ring disabled:cursor-not-allowed disabled:opacity-60",
              fieldErrors.content
                ? "border-error focus-visible:outline-error"
                : "border-border hover:border-border-strong",
            )}
          />
          {fieldErrors.content?.[0] ? (
            <p id={contentErrorId} className="text-caption text-error">
              {fieldErrors.content[0]}
            </p>
          ) : null}
        </div>

        {/* B. Optional tags */}
        <div className="flex flex-col gap-2">
          <label htmlFor={tagsId} className="text-body-sm font-medium text-ink">
            Tags{" "}
            <span className="font-normal text-ink-subtle">(optional)</span>
          </label>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id={tagsId}
              type="text"
              placeholder={
                tags.length >= QUESTION_MAX_TAGS
                  ? `Maximum of ${QUESTION_MAX_TAGS} tags reached`
                  : "Add a tag and press Enter or comma"
              }
              disabled={tags.length >= QUESTION_MAX_TAGS}
              aria-invalid={displayedTagError ? true : undefined}
              aria-describedby={
                [displayedTagError ? tagsErrorId : undefined, tagsHintId]
                  .filter(Boolean)
                  .join(" ") || undefined
              }
              value={tagInput}
              onChange={(event) => {
                setTagInput(event.target.value);
                if (tagError) setTagError(undefined);
              }}
              onKeyDown={handleTagKeyDown}
              className={cn(
                "min-h-10 flex-1 rounded-md border bg-surface-elevated px-3.5 py-2 text-body-sm text-ink placeholder:text-ink-subtle/80 transition-colors duration-[var(--duration-fast)] focus-visible:border-ring disabled:cursor-not-allowed disabled:opacity-60",
                displayedTagError
                  ? "border-error focus-visible:outline-error"
                  : "border-border hover:border-border-strong",
              )}
            />
            <Button
              type="button"
              variant="outline"
              size="md"
              disabled={
                tags.length >= QUESTION_MAX_TAGS || tagInput.trim().length === 0
              }
              onClick={() => addTag(tagInput)}
              className="sm:w-auto"
            >
              Add Tag
            </Button>
          </div>

          {tags.length > 0 ? (
            <ul
              aria-label="Added tags"
              className="flex flex-wrap items-center gap-2 pt-1"
            >
              {tags.map((tag) => (
                <li
                  key={tag}
                  className="inline-flex items-center gap-1.5 rounded-pill border border-border bg-blush/70 py-1 ps-3 pe-1.5 font-mono text-caption text-primary"
                >
                  <span>{tag}</span>
                  <button
                    type="button"
                    aria-label={`Remove tag ${tag}`}
                    onClick={() => removeTag(tag)}
                    className="inline-flex size-5 items-center justify-center rounded-pill text-primary/80 transition-colors hover:bg-primary hover:text-on-primary"
                  >
                    <CloseIcon className="size-3" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}

          {displayedTagError ? (
            <p id={tagsErrorId} className="text-caption text-error">
              {displayedTagError}
            </p>
          ) : (
            <p id={tagsHintId} className="text-caption text-ink-subtle">
              Tags help others discover your question (up to {QUESTION_MAX_TAGS}{" "}
              tags). Press Enter or comma to add.
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col-reverse gap-3 border-t border-border-subtle pt-5 sm:flex-row sm:items-center sm:justify-end">
          <Link
            href="/questions"
            className={buttonVariants({
              variant: "outline",
              size: "md",
              className: "w-full sm:w-auto",
            })}
          >
            Cancel
          </Link>
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={submitting}
            className="w-full sm:w-auto"
          >
            {submitting ? "Posting..." : "Post Question"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
