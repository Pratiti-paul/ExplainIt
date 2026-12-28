"use client";

import { unstable_rethrow, useRouter } from "next/navigation";
import { useState } from "react";
import { CheckCircleIcon } from "@/components/ui";
import { cn } from "@/lib/cn";
import { toggleAcceptedAnswerAction } from "../actions";

export interface AnswerAcceptButtonProps {
  questionId: string;
  answerId: string;
  isAccepted: boolean;
}

export function AnswerAcceptButton({
  questionId,
  answerId,
  isAccepted,
}: AnswerAcceptButtonProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleToggle() {
    if (pending) return;
    setError(null);
    setPending(true);

    try {
      const result = await toggleAcceptedAnswerAction({
        questionId,
        answerId,
        accept: !isAccepted,
      });

      if (!result.success) {
        setError(result.message);
        return;
      }

      router.refresh();
    } catch (err) {
      unstable_rethrow(err);
      setError("Unable to update accepted answer.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1 sm:items-end">
      <button
        type="button"
        disabled={pending}
        aria-pressed={isAccepted}
        onClick={handleToggle}
        className={cn(
          "inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-pill border px-3 py-1 text-caption font-medium transition-colors duration-[var(--duration-fast)] disabled:cursor-not-allowed disabled:opacity-60",
          isAccepted
            ? "border-success-border bg-success-soft text-success hover:bg-surface-subtle hover:text-ink-muted hover:border-border"
            : "border-border bg-surface-elevated text-ink-muted hover:border-success-border hover:bg-success-soft hover:text-success",
        )}
      >
        <CheckCircleIcon className="size-3.5" aria-hidden="true" />
        <span>
          {pending
            ? "Saving..."
            : isAccepted
              ? "Accepted (Unaccept)"
              : "Accept Answer"}
        </span>
      </button>
      {error ? (
        <p role="alert" className="text-caption text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
