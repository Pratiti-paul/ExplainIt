import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Badge,
  CheckCircleIcon,
  MessageSquareIcon,
  NavGlyph,
} from "@/components/ui";
import {
  AnswerForm,
  AnswersSection,
  UpvoteButton,
} from "@/features/questions/components";
import { parseAnswerSort } from "@/features/questions/feed-query";
import { fetchQuestionDetail } from "@/features/questions/queries";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function getMetadataTitle(content: string): string {
  const firstLine = content.split(/\r?\n/)[0]?.trim() || "Question";
  return firstLine.length > 60 ? `${firstLine.slice(0, 57)}...` : firstLine;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  try {
    const question = await prisma.question.findUnique({
      where: { id },
      select: { content: true },
    });
    return {
      title: question ? getMetadataTitle(question.content) : "Question Not Found",
    };
  } catch {
    return { title: "Question" };
  }
}

export default async function QuestionDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ answers?: string }>;
}) {
  const { id } = await params;
  const queryParams = await searchParams;
  const answerSort = parseAnswerSort(queryParams.answers);

  const user = await requireAuthenticatedUser(`/questions/${id}`);
  const question = await fetchQuestionDetail(id, answerSort, user.id);

  if (!question) {
    notFound();
  }

  const isSolved = question.status === "SOLVED";
  const isQuestionAuthor = question.authorId === user.id;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-8">
      <div>
        <Link
          href="/questions"
          className="inline-flex items-center text-body-sm text-ink-muted transition-colors hover:text-primary"
        >
          &larr; Back to Ask &amp; Answer
        </Link>
      </div>

      {/* Question Card */}
      <article className="flex flex-col gap-5 rounded-card border border-border bg-surface-elevated p-6 shadow-card sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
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
              className="font-mono text-caption text-ink-subtle"
            >
              {question.postedAtLabel}
            </time>
            <span aria-hidden="true" className="text-ink-subtle">
              &middot;
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-caption text-ink-muted">
              <MessageSquareIcon className="size-3.5" aria-hidden="true" />
              {question.answersCount}{" "}
              {question.answersCount === 1 ? "answer" : "answers"}
            </span>
            {question.community ? (
              <>
                <span aria-hidden="true" className="text-ink-subtle">
                  &middot;
                </span>
                <Link
                  href={`/communities/${question.community.slug}`}
                  className="inline-flex items-center gap-1 rounded-pill border border-border bg-blush/55 px-2.5 py-0.5 font-mono text-[0.6875rem] font-medium text-primary transition-colors duration-[var(--duration-fast)] hover:border-border-strong hover:bg-blush hover:text-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <NavGlyph name="communities" className="size-3 shrink-0" />
                  <span>{question.community.name}</span>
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

        <p className="whitespace-pre-wrap break-words font-display text-display-md font-bold leading-snug text-ink-heading">
          {question.content}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
          <UpvoteButton
            targetType="question"
            targetId={question.id}
            initialVotesCount={question.votesCount}
            initialHasUpvoted={question.hasUpvoted}
            orientation="horizontal"
          />

          {question.tags.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {question.tags.map((tag) => (
                <Link
                  key={tag}
                  href={`/questions?q=${encodeURIComponent(tag)}`}
                  className="rounded-pill border border-border bg-surface-subtle px-3 py-1 font-mono text-caption text-ink-muted transition-colors duration-[var(--duration-fast)] hover:border-border-strong hover:bg-blush/55 hover:text-primary"
                >
                  {tag}
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </article>

      {/* Answers Section */}
      <AnswersSection
        questionId={question.id}
        answers={question.answers}
        answersCount={question.answersCount}
        answerSort={answerSort}
        isQuestionAuthor={isQuestionAuthor}
      />

      {/* Answer Submission Form (available to every authenticated user, including author) */}
      <AnswerForm questionId={question.id} />
    </div>
  );
}
