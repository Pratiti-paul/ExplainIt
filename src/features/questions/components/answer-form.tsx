"use client";

import { unstable_rethrow, useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import {
  AlertCircleIcon,
  Button,
  Card,
  CheckCircleIcon,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { createAnswerAction } from "../actions";
import { createAnswerSchema } from "../validation";

export interface AnswerFormProps {
  questionId: string;
}

export function AnswerForm({ questionId }: AnswerFormProps) {
  const router = useRouter();
  const textareaId = useId();
  const errorId = `${textareaId}-error`;

  const [content, setContent] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [postedNotice, setPostedNotice] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setFieldError(undefined);
    setFormError(null);
    setPostedNotice(false);

    const parsed = createAnswerSchema.safeParse({ questionId, content });
    if (!parsed.success) {
      const contentErr = parsed.error.flatten().fieldErrors.content?.[0];
      setFieldError(contentErr);
      setFormError(contentErr ?? "Please review your answer and try again.");
      return;
    }

    setSubmitting(true);

    try {
      const result = await createAnswerAction(parsed.data);
      if (!result.success) {
        setFieldError(result.fieldErrors?.content?.[0]);
        setFormError(result.message);
        return;
      }

      setContent("");
      setPostedNotice(true);
      router.refresh();
    } catch (error) {
      unstable_rethrow(error);
      setFormError("Unable to post your answer right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card variant="elevated" className="p-6 sm:p-8">
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <h2 className="font-display text-display-md font-bold text-ink-heading">
          Your Answer
        </h2>

        {postedNotice ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-md border border-success-border bg-success-soft px-3.5 py-3 text-body-sm text-success"
          >
            <CheckCircleIcon className="mt-0.5 size-4 shrink-0" />
            <p className="leading-snug">Your answer has been posted.</p>
          </div>
        ) : null}

        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-md border border-error-border bg-error-soft px-3.5 py-3 text-body-sm text-error"
          >
            <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
            <p className="leading-snug">{formError}</p>
          </div>
        ) : null}

        <div className="flex flex-col gap-1.5">
          <label htmlFor={textareaId} className="sr-only">
            Your Answer
          </label>
          <textarea
            id={textareaId}
            name="content"
            required
            rows={8}
            placeholder="Share your explanation, solution or perspective..."
            aria-invalid={fieldError ? true : undefined}
            aria-describedby={fieldError ? errorId : undefined}
            value={content}
            onChange={(event) => {
              setContent(event.target.value);
              if (fieldError) setFieldError(undefined);
              if (postedNotice) setPostedNotice(false);
            }}
            className={cn(
              "min-h-44 w-full resize-y rounded-md border bg-surface-elevated px-4 py-3 text-body leading-relaxed text-ink placeholder:text-ink-subtle/80 transition-colors duration-[var(--duration-fast)] ease-[var(--ease-editorial)] focus-visible:border-ring disabled:cursor-not-allowed disabled:opacity-60",
              fieldError
                ? "border-error focus-visible:outline-error"
                : "border-border hover:border-border-strong",
            )}
          />
          {fieldError ? (
            <p id={errorId} className="text-caption text-error">
              {fieldError}
            </p>
          ) : null}
        </div>

        <div className="flex justify-end border-t border-border-subtle pt-4">
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={submitting}
            className="w-full sm:w-auto"
          >
            {submitting ? "Posting..." : "Post Answer"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
