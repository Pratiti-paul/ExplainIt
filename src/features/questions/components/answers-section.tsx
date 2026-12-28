import { Badge, Card, CheckCircleIcon } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { AnswerItem, AnswerSort } from "../types";
import { AnswerAcceptButton } from "./answer-accept-button";
import { AnswerSortSelect } from "./answer-sort-select";
import { UpvoteButton } from "./upvote-button";

export interface AnswersSectionProps {
  questionId: string;
  answers: readonly AnswerItem[];
  answersCount: number;
  answerSort: AnswerSort;
  isQuestionAuthor: boolean;
}

export function AnswersSection({
  questionId,
  answers,
  answersCount,
  answerSort,
  isQuestionAuthor,
}: AnswersSectionProps) {
  return (
    <section aria-label="Answers" className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-baseline gap-2.5">
          <h2 className="font-display text-display-md font-bold text-ink-heading">
            Answers
          </h2>
          <span className="font-mono text-caption text-ink-subtle">
            {answersCount} {answersCount === 1 ? "answer" : "answers"}
          </span>
        </div>

        {answersCount > 1 ? (
          <AnswerSortSelect questionId={questionId} sort={answerSort} />
        ) : null}
      </div>

      {answers.length > 0 ? (
        <div className="flex flex-col gap-4">
          {answers.map((answer) => (
            <article
              key={answer.id}
              id={`answer-${answer.id}`}
              className={cn(
                "flex flex-col gap-4 rounded-card border p-5 shadow-xs sm:p-6",
                answer.isAccepted
                  ? "border-success-border bg-success-soft/40"
                  : "border-border bg-surface-elevated",
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    title="Profile pages coming soon"
                    className="cursor-pointer font-mono text-caption font-medium text-primary underline decoration-tertiary/60 underline-offset-4 transition-colors duration-[var(--duration-fast)] hover:text-secondary hover:decoration-secondary"
                  >
                    @{answer.author.username}
                  </button>
                  <span aria-hidden="true" className="text-ink-subtle">
                    &middot;
                  </span>
                  <time
                    dateTime={answer.createdAtIso}
                    className="whitespace-nowrap font-mono text-caption text-ink-subtle"
                  >
                    {answer.postedAtLabel}
                  </time>
                </div>

                {answer.isAccepted ? (
                  <Badge variant="success">
                    <CheckCircleIcon className="size-3" />
                    Accepted Answer
                  </Badge>
                ) : null}
              </div>

              <p className="whitespace-pre-wrap break-words text-body leading-relaxed text-ink">
                {answer.content}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3">
                <UpvoteButton
                  targetType="answer"
                  targetId={answer.id}
                  initialVotesCount={answer.votesCount}
                  initialHasUpvoted={answer.hasUpvoted}
                  orientation="horizontal"
                />
                {isQuestionAuthor ? (
                  <AnswerAcceptButton
                    questionId={questionId}
                    answerId={answer.id}
                    isAccepted={answer.isAccepted}
                  />
                ) : null}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Card variant="subtle" className="px-6 py-10 text-center">
          <p className="font-display text-display-sm font-bold text-ink-heading">
            No answers yet
          </p>
          <p className="mt-1.5 text-body-sm text-ink-muted">
            Be the first to share an explanation or solution below.
          </p>
        </Card>
      )}
    </section>
  );
}
