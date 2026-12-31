import { prisma } from "@/lib/prisma";
import {
  buildCommunityWhere,
  COMMUNITIES_MAX_LOADED,
  COMMUNITIES_PAGE_SIZE,
  escapeLikePattern,
  formatCommunityDate,
  mapCommunitySummaryRecord,
} from "./query-helpers";
import {
  COMMUNITY_CATEGORIES,
  type CommunitiesListResult,
  type CommunityCategory,
  type CommunityCategoryFilter,
  type CommunityChipItem,
  type CommunityDetailItem,
  type CommunityManageData,
  type CommunityModerationQuestionItem,
  type CommunityOptionItem,
  type CommunityScope,
} from "./types";
import { getCommunityMonogram } from "./validation";

export async function fetchCommunityOptions(): Promise<CommunityOptionItem[]> {
  try {
    const rows = await prisma.community.findMany({
      orderBy: [{ name: "asc" }],
      select: {
        id: true,
        slug: true,
        name: true,
        category: true,
      },
    });

    return rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      category: (COMMUNITY_CATEGORIES as readonly string[]).includes(row.category)
        ? (row.category as CommunityCategory)
        : "Other",
    }));
  } catch (error) {
    logSanitizedError("communities-options", error);
    return [];
  }
}

function logSanitizedError(scope: string, error: unknown) {
  const name = error instanceof Error ? error.name : "UnknownError";
  const code =
    error &&
    typeof error === "object" &&
    "code" in error &&
    typeof error.code === "string"
      ? error.code
      : undefined;
  const message = error instanceof Error ? error.message : "unknown_error";
  console.error(`[${scope}]`, { name, code, message });
}

export async function fetchCommunitiesList({
  query = "",
  category = "All",
  scope = "all",
  page = 1,
  viewerUserId,
}: {
  query?: string;
  category?: CommunityCategoryFilter;
  scope?: CommunityScope;
  page?: number;
  viewerUserId?: string | null;
}): Promise<CommunitiesListResult> {
  const trimmedQuery = query.trim();
  const safePage = Math.max(1, page);
  const take = Math.min(safePage * COMMUNITIES_PAGE_SIZE, COMMUNITIES_MAX_LOADED);
  const authenticatedUserId = viewerUserId?.trim() || null;
  const effectiveScope: CommunityScope = authenticatedUserId ? scope : "all";

  try {
    let matchingIds: string[] | undefined;
    if (trimmedQuery.length > 0) {
      const pattern = `%${escapeLikePattern(trimmedQuery)}%`;
      const rows = await prisma.$queryRaw<{ id: string }[]>`
        SELECT "id"
        FROM "Community"
        WHERE "name" ILIKE ${pattern} ESCAPE '\\'
           OR "description" ILIKE ${pattern} ESCAPE '\\'
           OR "category" ILIKE ${pattern} ESCAPE '\\'
           OR EXISTS (
             SELECT 1
             FROM unnest("tags") AS tag
             WHERE tag ILIKE ${pattern} ESCAPE '\\'
           )
      `;
      matchingIds = rows.map((row) => row.id);
    }

    const myMembershipsPromise = authenticatedUserId
      ? prisma.communityMember.findMany({
          where: { userId: authenticatedUserId },
          orderBy: { joinedAt: "desc" },
          select: {
            role: true,
            community: {
              select: {
                id: true,
                slug: true,
                name: true,
              },
            },
          },
        })
      : Promise.resolve([]);

    if (matchingIds !== undefined && matchingIds.length === 0) {
      const myMemberships = await myMembershipsPromise;
      const myCommunities: CommunityChipItem[] = myMemberships.map((m) => ({
        id: m.community.id,
        slug: m.community.slug,
        name: m.community.name,
        monogram: getCommunityMonogram(m.community.name),
        role: m.role,
      }));

      return {
        status: "ok",
        communities: [],
        myCommunities,
        totalCount: 0,
        hasMore: false,
        page: safePage,
        pageSize: COMMUNITIES_PAGE_SIZE,
      };
    }

    const where = buildCommunityWhere({
      category,
      scope: effectiveScope,
      matchingIds,
      viewerUserId: authenticatedUserId ?? undefined,
    });

    const [rows, totalCount, myMemberships] = await Promise.all([
      prisma.community.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take,
        select: {
          id: true,
          slug: true,
          name: true,
          description: true,
          category: true,
          tags: true,
          createdAt: true,
          createdBy: {
            select: {
              username: true,
            },
          },
          _count: {
            select: {
              members: true,
            },
          },
          ...(authenticatedUserId
            ? {
                members: {
                  where: { userId: authenticatedUserId },
                  select: { role: true },
                  take: 1,
                },
              }
            : {}),
        },
      }),
      prisma.community.count({ where }),
      myMembershipsPromise,
    ]);

    const myCommunities: CommunityChipItem[] = myMemberships.map((m) => ({
      id: m.community.id,
      slug: m.community.slug,
      name: m.community.name,
      monogram: getCommunityMonogram(m.community.name),
      role: m.role,
    }));

    return {
      status: "ok",
      communities: rows.map(mapCommunitySummaryRecord),
      myCommunities,
      totalCount,
      hasMore: rows.length < totalCount && take < COMMUNITIES_MAX_LOADED,
      page: safePage,
      pageSize: COMMUNITIES_PAGE_SIZE,
    };
  } catch (error) {
    logSanitizedError("communities-list", error);
    return {
      status: "error",
      message: "Unable to load communities right now. Please try again shortly.",
    };
  }
}

export async function fetchCommunityDetailBySlug(
  slug: string,
  viewerUserId?: string | null,
): Promise<CommunityDetailItem | null> {
  const authenticatedUserId = viewerUserId?.trim() || null;

  const community = await prisma.community.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
      category: true,
      tags: true,
      guidelines: true,
      createdAt: true,
      createdBy: {
        select: {
          username: true,
        },
      },
      _count: {
        select: {
          members: true,
          questions: true,
        },
      },
    },
  });

  if (!community) return null;

  // Member roster is only queried and returned to authenticated viewers.
  const memberRows = authenticatedUserId
    ? await prisma.communityMember.findMany({
        where: { communityId: community.id },
        orderBy: [{ role: "asc" }, { joinedAt: "asc" }],
        select: {
          id: true,
          userId: true,
          role: true,
          joinedAt: true,
          user: {
            select: {
              username: true,
            },
          },
        },
      })
    : [];

  const viewerMembership = authenticatedUserId
    ? memberRows.find((member) => member.userId === authenticatedUserId)
    : undefined;
  const ownerCount = memberRows.filter(
    (member) => member.role === "OWNER",
  ).length;

  const summary = mapCommunitySummaryRecord({
    id: community.id,
    slug: community.slug,
    name: community.name,
    description: community.description,
    category: community.category,
    tags: community.tags,
    createdAt: community.createdAt,
    createdBy: community.createdBy,
    _count: community._count,
    members: viewerMembership ? [{ role: viewerMembership.role }] : [],
  });

  return {
    ...summary,
    guidelines: [...community.guidelines],
    ownerCount,
    questionsCount: community._count.questions,
    members: memberRows.map((member) => ({
      id: member.id,
      username: member.user.username,
      role: member.role,
      joinedAtIso: member.joinedAt.toISOString(),
      joinedAtLabel: formatCommunityDate(member.joinedAt),
    })),
  };
}

function mapModerationQuestion(row: {
  id: string;
  content: string;
  tags: string[];
  status: "OPEN" | "SOLVED";
  createdAt: Date;
  removedFromCommunityAt: Date | null;
  author: { username: string };
  _count: { answers: number; votes: number };
}): CommunityModerationQuestionItem {
  return {
    id: row.id,
    content: row.content,
    authorUsername: row.author.username,
    tags: [...row.tags],
    answersCount: row._count.answers,
    votesCount: row._count.votes,
    isSolved: row.status === "SOLVED",
    createdAtIso: row.createdAt.toISOString(),
    createdAtLabel: formatCommunityDate(row.createdAt),
    removedAtIso: row.removedFromCommunityAt
      ? row.removedFromCommunityAt.toISOString()
      : null,
    removedAtLabel: row.removedFromCommunityAt
      ? formatCommunityDate(row.removedFromCommunityAt)
      : null,
  };
}

export async function fetchCommunityManageData(
  slug: string,
  viewerUserId: string,
): Promise<
  | { status: "not_found" }
  | { status: "forbidden"; communityName: string; slug: string }
  | { status: "ok"; data: CommunityManageData }
> {
  const detail = await fetchCommunityDetailBySlug(slug, viewerUserId);
  if (!detail) {
    return { status: "not_found" };
  }

  if (detail.viewerRole !== "OWNER") {
    return {
      status: "forbidden",
      communityName: detail.name,
      slug: detail.slug,
    };
  }

  const questionSelect = {
    id: true,
    content: true,
    tags: true,
    status: true,
    createdAt: true,
    removedFromCommunityAt: true,
    author: { select: { username: true } },
    _count: { select: { answers: true, votes: true } },
  } as const;

  const [activeRows, removedRows] = await Promise.all([
    prisma.question.findMany({
      where: { communityId: detail.id },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 50,
      select: questionSelect,
    }),
    prisma.question.findMany({
      where: { removedFromCommunityId: detail.id, communityId: null },
      orderBy: [{ removedFromCommunityAt: "desc" }, { id: "desc" }],
      take: 50,
      select: questionSelect,
    }),
  ]);

  return {
    status: "ok",
    data: {
      ...detail,
      removedQuestionsCount: removedRows.length,
      activeQuestions: activeRows.map(mapModerationQuestion),
      removedQuestions: removedRows.map(mapModerationQuestion),
    },
  };
}
