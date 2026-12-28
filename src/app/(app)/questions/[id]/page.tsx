import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Badge,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  CheckCircleIcon,
} from "@/components/ui";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

async function loadQuestionById(id: string) {
  return prisma.question.findUnique({
    where: { id },
    select: {
      id: true,
      content: true,
      tags: true,
      status: true,
      viewCount: true,
      createdAt: true,
      author: {
        select: {
          username: true,
        },
      },
    },
  });
}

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

export default async function QuestionDetailPlaceholderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireAuthenticatedUser(`/questions/${id}`);

  const question = await loadQuestionById(id);
  if (!question) {
    notFound();
  }

  const isSolved = question.status === "SOLVED";
  const formattedDate = new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
  }).format(question.createdAt);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div>
        <Link
          href="/questions"
          className="inline-flex items-center text-body-sm text-ink-muted transition-colors hover:text-primary"
        >
          &larr; Back to Ask &amp; Answer
        </Link>
      </div>

      <article className="flex flex-col gap-5 rounded-card border border-border bg-surface-elevated p-6 shadow-card sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-4">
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
            <span className="font-mono text-caption text-ink-subtle">
              {formattedDate}
            </span>
          </div>

          <Badge variant={isSolved ? "success" : "blush"}>
            {isSolved ? (
              <>
                <CheckCircleIcon className="size-3" />
                Solved
              </>
            ) : (
              "Open"
            )}
          </Badge>
        </div>

        <p className="whitespace-pre-wrap break-words font-display text-display-md font-bold leading-snug text-ink-heading">
          {question.content}
        </p>

        {question.tags.length > 0 ? (
          <div className="flex flex-wrap gap-2 border-t border-border-subtle pt-4">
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
      </article>

      <Card variant="subtle" className="p-6">
        <CardHeader>
          <CardTitle>Answers are coming soon</CardTitle>
          <CardDescription>
            Your question has been saved. Answer submission, comments, and
            accepted explanations will be added in the next phase.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
