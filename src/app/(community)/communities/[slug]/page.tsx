import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CommunityDetailView } from "@/features/communities/components";
import { fetchCommunityDetailBySlug } from "@/features/communities/queries";
import {
  parseQuestionPage,
  parseQuestionSort,
} from "@/features/questions/feed-query";
import { fetchQuestionFeed } from "@/features/questions/queries";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const community = await prisma.community.findUnique({
      where: { slug },
      select: { name: true },
    });
    return {
      title: community ? community.name : "Community Not Found",
    };
  } catch {
    return { title: "Community" };
  }
}

export default async function CommunityDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string; sort?: string; page?: string }>;
}) {
  const { slug } = await params;
  const queryParams = await searchParams;
  const discussionsQuery =
    typeof queryParams.q === "string" ? queryParams.q.trim() : "";
  const discussionsSort = parseQuestionSort(queryParams.sort);
  const discussionsPage = parseQuestionPage(queryParams.page);

  const user = await getCurrentUser();
  const community = await fetchCommunityDetailBySlug(slug, user?.id ?? null);

  if (!community) {
    notFound();
  }

  const discussionsFeed = await fetchQuestionFeed({
    communityId: community.id,
    query: discussionsQuery,
    sort: discussionsSort,
    page: discussionsPage,
    viewerUserId: user?.id,
  });

  return (
    <CommunityDetailView
      community={community}
      discussions={discussionsFeed.status === "ok" ? discussionsFeed.questions : []}
      discussionsTotalCount={
        discussionsFeed.status === "ok" ? discussionsFeed.totalCount : 0
      }
      discussionsHasMore={
        discussionsFeed.status === "ok" ? discussionsFeed.hasMore : false
      }
      discussionsPage={
        discussionsFeed.status === "ok" ? discussionsFeed.page : discussionsPage
      }
      discussionsQuery={discussionsQuery}
      discussionsSort={discussionsSort}
      isAuthenticated={Boolean(user)}
      discussionsLoadError={
        discussionsFeed.status === "error" ? discussionsFeed.message : undefined
      }
    />
  );
}
