import type { Metadata } from "next";
import Link from "next/link";
import { SectionHeading } from "@/components/common";
import { buttonVariants, PlusIcon } from "@/components/ui";
import { QuestionFeed } from "@/features/questions/components";
import {
  DISCOVERY_TAGS,
  DISCOVERY_TOPICS,
} from "@/features/questions/data/discovery";
import {
  parseQuestionFilter,
  parseQuestionPage,
  parseQuestionSort,
} from "@/features/questions/feed-query";
import { fetchQuestionFeed } from "@/features/questions/queries";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Ask & Answer",
};

export const dynamic = "force-dynamic";

export default async function QuestionsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    filter?: string;
    sort?: string;
    page?: string;
  }>;
}) {
  const user = await requireAuthenticatedUser("/questions");

  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim() : "";
  const filter = parseQuestionFilter(params.filter);
  const sort = parseQuestionSort(params.sort);
  const page = parseQuestionPage(params.page);

  const feed = await fetchQuestionFeed({
    query,
    filter,
    sort,
    page,
    viewerUserId: user.id,
  });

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
        questions={feed.status === "ok" ? feed.questions : []}
        totalCount={feed.status === "ok" ? feed.totalCount : 0}
        hasMore={feed.status === "ok" ? feed.hasMore : false}
        page={feed.status === "ok" ? feed.page : page}
        query={query}
        filter={filter}
        sort={sort}
        loadError={feed.status === "error" ? feed.message : undefined}
        trendingTopics={DISCOVERY_TOPICS}
        popularTags={DISCOVERY_TAGS}
      />
    </div>
  );
}
