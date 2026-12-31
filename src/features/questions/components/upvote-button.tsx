"use client";

import { unstable_rethrow, useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowUpIcon } from "@/components/ui";
import { cn } from "@/lib/cn";
import {
  toggleAnswerVoteAction,
  toggleQuestionVoteAction,
} from "../actions";

export interface UpvoteButtonProps {
  targetType: "question" | "answer";
  targetId: string;
  initialVotesCount: number;
  initialHasUpvoted: boolean;
  orientation?: "vertical" | "horizontal";
  className?: string;
}

export function UpvoteButton({
  targetType,
  targetId,
  initialVotesCount,
  initialHasUpvoted,
  orientation = "horizontal",
  className,
}: UpvoteButtonProps) {
  const router = useRouter();
  const [votesCount, setVotesCount] = useState(initialVotesCount);
  const [hasUpvoted, setHasUpvoted] = useState(initialHasUpvoted);
  const [prevVotesCount, setPrevVotesCount] = useState(initialVotesCount);
  const [prevHasUpvoted, setPrevHasUpvoted] = useState(initialHasUpvoted);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (
    prevVotesCount !== initialVotesCount ||
    prevHasUpvoted !== initialHasUpvoted
  ) {
    setPrevVotesCount(initialVotesCount);
    setPrevHasUpvoted(initialHasUpvoted);
    setVotesCount(initialVotesCount);
    setHasUpvoted(initialHasUpvoted);
  }

  async function handleToggle() {
    if (pending) return;
    setPending(true);
    setError(null);

    try {
      const result =
        targetType === "question"
          ? await toggleQuestionVoteAction({ questionId: targetId })
          : await toggleAnswerVoteAction({ answerId: targetId });

      if (!result.success) {
        setError(result.message);
        return;
      }

      setVotesCount(result.votesCount);
      setHasUpvoted(result.hasUpvoted);
      router.refresh();
    } catch (err) {
      unstable_rethrow(err);
      setError("Could not update vote.");
    } finally {
      setPending(false);
    }
  }

  const label = hasUpvoted
    ? `Remove upvote (${votesCount})`
    : `Upvote ${targetType} (${votesCount})`;

  return (
    <div className={cn("inline-flex flex-col items-center gap-1", className)}>
      <button
        type="button"
        onClick={handleToggle}
        disabled={pending}
        aria-pressed={hasUpvoted}
        aria-label={label}
        title={hasUpvoted ? "Remove upvote" : `Upvote ${targetType}`}
        className={cn(
          "inline-flex cursor-pointer items-center justify-center rounded-sm border font-mono transition-colors duration-[var(--duration-fast)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60",
          orientation === "vertical"
            ? "w-full flex-col gap-0.5 py-1.5"
            : "min-h-8 gap-1.5 rounded-pill px-2.5 py-1 text-caption",
          hasUpvoted
            ? "border-primary bg-primary text-on-primary shadow-xs hover:bg-primary-hover"
            : "border-border bg-surface-elevated text-ink-muted hover:border-border-strong hover:bg-blush/50 hover:text-primary",
        )}
      >
        <ArrowUpIcon className="size-3.5 shrink-0" aria-hidden="true" />
        <span className="text-caption font-medium leading-none">
          {votesCount}
        </span>
      </button>
      {error ? (
        <span role="alert" className="text-[0.6875rem] leading-tight text-error">
          {error}
        </span>
      ) : null}
    </div>
  );
}
