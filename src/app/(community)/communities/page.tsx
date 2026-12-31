import type { Metadata } from "next";
import { CommunitiesBrowser } from "@/features/communities/components";
import { fetchCommunitiesList } from "@/features/communities/queries";
import {
  parseCommunityCategory,
  parseCommunityPage,
  parseCommunityScope,
} from "@/features/communities/query-helpers";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Communities",
};

export const dynamic = "force-dynamic";

export default async function CommunitiesPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    category?: string;
    scope?: string;
    page?: string;
  }>;
}) {
  const user = await getCurrentUser();

  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim() : "";
  const category = parseCommunityCategory(params.category);
  const scope = user ? parseCommunityScope(params.scope) : "all";
  const page = parseCommunityPage(params.page);

  const list = await fetchCommunitiesList({
    query,
    category,
    scope,
    page,
    viewerUserId: user?.id ?? null,
  });

  return (
    <CommunitiesBrowser
      communities={list.status === "ok" ? list.communities : []}
      myCommunities={list.status === "ok" ? list.myCommunities : []}
      totalCount={list.status === "ok" ? list.totalCount : 0}
      hasMore={list.status === "ok" ? list.hasMore : false}
      page={list.status === "ok" ? list.page : page}
      query={query}
      category={category}
      scope={scope}
      isAuthenticated={Boolean(user)}
      loadError={list.status === "error" ? list.message : undefined}
    />
  );
}
