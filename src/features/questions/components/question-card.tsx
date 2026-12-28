import Link from "next/link";
import {
  ArrowUpIcon,
  Avatar,
  Badge,
  CheckCircleIcon,
  MessageSquareIcon,
} from "@/components/ui";
import type { QuestionItem } from "../types";

export interface QuestionCardProps {
  question: QuestionItem;
}

export function QuestionCard({ question }: QuestionCardProps) {
  const isSolved = question.status === "solved";

  return (
    <Link
      href={`/questions/${question.id}`}
      className="group block rounded-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <article className="flex flex-col gap-4 rounded-card border border-border bg-surface-elevated p-5 shadow-xs transition-all duration-[var(--duration-normal)] ease-[var(--ease-editorial)] group-hover:border-border-strong group-hover:shadow-card-hover sm:flex-row sm:gap-5 sm:p-6">
        {/* Compact vertical stats column on sm+ */}
        <div className="hidden w-16 shrink-0 flex-col items-center gap-2.5 border-e border-border-subtle pe-4 text-center sm:flex">
          <div className="flex flex-col items-center gap-0.5 text-primary">
            <ArrowUpIcon className="size-3.5" aria-hidden="true" />
            <span className="font-mono text-body-sm font-medium leading-none">
              {question.upvotes}
            </span>
            <span className="sr-only">upvotes</span>
          </div>

          <div
            className={
              isSolved
                ? "flex w-full flex-col items-center gap-0.5 rounded-sm border border-success-border bg-success-soft py-1.5 text-success"
                : "flex w-full flex-col items-center gap-0.5 rounded-sm border border-border-subtle bg-surface-subtle py-1.5 text-ink-muted"
            }
          >
            <MessageSquareIcon className="size-3.5" aria-hidden="true" />
            <span className="font-mono text-body-sm font-medium leading-none">
              {question.answersCount}
            </span>
            <span className="sr-only">answers</span>
          </div>
        </div>

        {/* Main question body */}
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-caption text-secondary">
              {question.category}
            </span>
            <Badge variant={isSolved ? "success" : "blush"}>
              {isSolved ? (
                <>
                  <CheckCircleIcon className="size-3" />
                  Solved
                </>
              ) : (
                "Unanswered"
              )}
            </Badge>
          </div>

          <div className="flex flex-col gap-1.5">
            <h3 className="font-display text-display-sm font-bold leading-snug text-ink-heading transition-colors duration-[var(--duration-fast)] group-hover:text-secondary">
              {question.title}
            </h3>
            <p className="line-clamp-2 text-body-sm text-ink-muted">
              {question.preview}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {question.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-pill border border-border-subtle bg-surface-subtle px-2.5 py-0.5 font-mono text-[0.6875rem] text-ink-muted"
              >
                {tag}
              </span>
            ))}
          </div>

          <div className="mt-1 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-3">
            <div className="flex min-w-0 items-center gap-2">
              <Avatar
                name={question.author.name}
                src={question.author.image}
                size="sm"
              />
              <span className="truncate font-mono text-caption text-ink-muted">
                @{question.author.username}
              </span>
              <span aria-hidden="true" className="text-ink-subtle">
                &middot;
              </span>
              <span className="whitespace-nowrap font-mono text-caption text-ink-subtle">
                {question.postedAtLabel}
              </span>
            </div>

            {/* Inline metrics on mobile */}
            <div className="flex items-center gap-3 font-mono text-caption text-ink-muted sm:hidden">
              <span className="inline-flex items-center gap-1 text-primary">
                <ArrowUpIcon className="size-3.5" aria-hidden="true" />
                {question.upvotes}
              </span>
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
        </div>
      </article>
    </Link>
  );
}
