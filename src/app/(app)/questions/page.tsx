import type { Metadata } from "next";
import Link from "next/link";
import { SectionHeading } from "@/components/common";
import { buttonVariants, PlusIcon } from "@/components/ui";
import { QuestionFeed } from "@/features/questions/components";
import {
  POPULAR_TAGS,
  SAMPLE_QUESTIONS,
  TRENDING_TOPICS,
} from "@/features/questions/data/sample-questions";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Ask & Answer",
};

export const dynamic = "force-dynamic";

export default async function QuestionsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireAuthenticatedUser("/questions");
  const params = await searchParams;
  const initialQuery = typeof params.q === "string" ? params.q : "";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading
          as="h1"
          title="Ask & Answer"
          description="Questions are the beginning of understanding."
        />

        <Link
          href="/questions/ask"
          className={buttonVariants({
            variant: "primary",
            size: "md",
            className: "w-full shrink-0 sm:w-auto",
          })}
        >
          <PlusIcon className="size-4" />
          Ask a Question
        </Link>
      </div>

      <QuestionFeed
        questions={SAMPLE_QUESTIONS}
        trendingTopics={TRENDING_TOPICS}
        popularTags={POPULAR_TAGS}
        initialQuery={initialQuery}
      />
    </div>
  );
}
