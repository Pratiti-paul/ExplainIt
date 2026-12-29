"use client";

import Link from "next/link";
import {
  Badge,
  CheckCircleIcon,
  MessageSquareIcon,
  NavGlyph,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import type { QuestionItem } from "../types";
import { UpvoteButton } from "./upvote-button";

export interface QuestionCardProps {
  question: QuestionItem;
  activeQuery?: string;
  onSelectTag?: (tag: string) => void;
  showCommunityLabel?: boolean;
}

export function QuestionCard({
  question,
  activeQuery = "",
  onSelectTag,
  showCommunityLabel = true,
}: QuestionCardProps) {
  const isSolved = question.status === "SOLVED";
  const normalizedActive = activeQuery.trim().toLowerCase();

  return (
    <article className="flex flex-col gap-4 rounded-card border border-border bg-surface-elevated p-5 shadow-xs transition-all duration-[var(--duration-normal)] ease-[var(--ease-editorial)] hover:border-border-strong hover:shadow-card-hover sm:flex-row sm:gap-5 sm:p-6">
      {/* Compact vertical vote/answer column on sm+ */}
      <div className="hidden w-16 shrink-0 flex-col items-center gap-2.5 border-e border-border-subtle pe-4 text-center sm:flex">
        <UpvoteButton
          targetType="question"
          targetId={question.id}
          initialVotesCount={question.votesCount}
          initialHasUpvoted={question.hasUpvoted}
          orientation="vertical"
          className="w-full"
        />

        <div
          className={
            isSolved
              ? "flex w-full flex-col items-center gap-0.5 rounded-sm border border-success-border bg-success-soft py-1.5 text-success"
              : "flex w-full flex-col items-center gap-0.5 rounded-sm border border-border-subtle bg-surface-subtle py-1.5 text-ink-muted"
          }
        >
          <MessageSquareIcon className="size-3.5" aria-hidden="true" />
          <span className="font-mono text-caption font-medium leading-none">
            {question.answersCount}
          </span>
          <span className="sr-only">
            {question.answersCount === 1 ? "answer" : "answers"}
          </span>
        </div>
      </div>

      {/* Main question body */}
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              title="Profile pages coming soon"
              className="cursor-pointer font-mono text-caption font-medium text-primary underline decoration-tertiary/60 underline-offset-4 transition-colors duration-[var(--duration-fast)] hover:text-secondary hover:decoration-secondary"
            >
              @{question.author.username}
            </button>
            <span aria-hidden="true" className="text-ink-subtle">
              &middot;
            </span>
            <time
              dateTime={question.createdAtIso}
              className="whitespace-nowrap font-mono text-caption text-ink-subtle"
            >
              {question.postedAtLabel}
            </time>
            {showCommunityLabel && question.community ? (
              <>
                <span aria-hidden="true" className="text-ink-subtle">
                  &middot;
                </span>
                <Link
                  href={`/communities/${question.community.slug}`}
                  className="inline-flex items-center gap-1 rounded-pill border border-border bg-blush/55 px-2.5 py-0.5 font-mono text-[0.6875rem] font-medium text-primary transition-colors duration-[var(--duration-fast)] hover:border-border-strong hover:bg-blush hover:text-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <NavGlyph name="communities" className="size-3 shrink-0" />
                  <span className="max-w-44 truncate">
                    {question.community.name}
                  </span>
                </Link>
              </>
            ) : null}
          </div>

          {isSolved ? (
            <Badge variant="success">
              <CheckCircleIcon className="size-3" />
              Solved
            </Badge>
          ) : null}
        </div>

        <Link
          href={`/questions/${question.id}`}
          className="group block rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <p className="line-clamp-4 whitespace-pre-line break-words font-display text-[1.1875rem] font-bold leading-snug text-ink-heading transition-colors duration-[var(--duration-fast)] group-hover:text-secondary">
            {question.content}
          </p>
        </Link>

        {question.tags.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {question.tags.map((tag) => {
              const isActive = normalizedActive === tag.toLowerCase();
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onSelectTag?.(tag)}
                  className={cn(
                    "cursor-pointer rounded-pill border px-2.5 py-0.5 font-mono text-[0.6875rem] transition-colors duration-[var(--duration-fast)]",
                    isActive
                      ? "border-primary bg-primary text-on-primary"
                      : "border-border-subtle bg-surface-subtle text-ink-muted hover:border-border-strong hover:bg-blush/55 hover:text-primary",
                  )}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Inline metrics on mobile */}
        <div className="flex flex-wrap items-center gap-3 border-t border-border-subtle pt-3 font-mono text-caption text-ink-muted sm:hidden">
          <UpvoteButton
            targetType="question"
            targetId={question.id}
            initialVotesCount={question.votesCount}
            initialHasUpvoted={question.hasUpvoted}
            orientation="horizontal"
          />
          <span
            className={
              isSolved
                ? "inline-flex items-center gap-1 text-success"
                : "inline-flex items-center gap-1 text-ink-muted"
            }
          >
            <MessageSquareIcon className="size-3.5" aria-hidden="true" />
            {question.answersCount}
          </span>
        </div>
      </div>
    </article>
  );
}
