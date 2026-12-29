import type { Prisma } from "@prisma/client";
import type {
  AnswerItem,
  AnswerSort,
  QuestionFilter,
  QuestionItem,
  QuestionSort,
  QuestionStatus,
} from "./types";

export const QUESTIONS_PAGE_SIZE = 10;
export const QUESTIONS_MAX_LOADED = 100;

export interface QuestionFeedQueryOptions {
  query?: string;
  filter?: QuestionFilter;
  sort?: QuestionSort;
  page?: number;
  viewerUserId?: string;
  communityId?: string;
}

export interface QuestionDatabaseRow {
  id: string;
  content: string;
  tags: string[];
  status: QuestionStatus;
  viewCount: number;
  createdAt: Date;
  author: {
    username: string;
  };
  community?: {
    id: string;
    slug: string;
    name: string;
  } | null;
  _count: {
    answers: number;
    votes: number;
  };
  votes?: { id: string }[];
}

export function parseQuestionFilter(raw?: string): QuestionFilter {
  if (raw === "answered" || raw === "unanswered" || raw === "mine") return raw;
  return "all";
}

export function parseQuestionSort(raw?: string): QuestionSort {
  if (raw === "votes" || raw === "answers") return raw;
  return "newest";
}

export function parseAnswerSort(raw?: string): AnswerSort {
  if (raw === "oldest" || raw === "votes") return raw;
  return "newest";
}

export function buildAnswerOrderBy(
  sort: AnswerSort = "newest",
): Prisma.AnswerOrderByWithRelationInput[] {
  if (sort === "votes") {
    return [
      { isAccepted: "desc" },
      { votes: { _count: "desc" } },
      { createdAt: "desc" },
      { id: "desc" },
    ];
  }

  const direction: Prisma.SortOrder = sort === "oldest" ? "asc" : "desc";
  return [
    { isAccepted: "desc" },
    { createdAt: direction },
    { id: direction },
  ];
}

export interface AnswerDatabaseRow {
  id: string;
  content: string;
  isAccepted: boolean;
  createdAt: Date;
  author: {
    username: string;
  };
  _count: {
    votes: number;
  };
  votes?: { id: string }[];
}

export function mapAnswerRecord(row: AnswerDatabaseRow): AnswerItem {
  return {
    id: row.id,
    content: row.content,
    isAccepted: row.isAccepted,
    author: {
      username: row.author.username,
    },
    votesCount: row._count.votes,
    hasUpvoted: Boolean(row.votes && row.votes.length > 0),
    createdAtIso: row.createdAt.toISOString(),
    postedAtLabel: formatQuestionDate(row.createdAt),
  };
}

export function parseQuestionPage(raw?: string): number {
  const parsed = Number.parseInt(raw ?? "1", 10);
  if (!Number.isFinite(parsed) || parsed < 1) return 1;
  return Math.min(parsed, Math.ceil(QUESTIONS_MAX_LOADED / QUESTIONS_PAGE_SIZE));
}

export function escapeLikePattern(value: string): string {
  return value.replaceAll("\\", "\\\\").replaceAll("%", "\\%").replaceAll("_", "\\_");
}

export function buildQuestionWhere({
  filter = "all",
  matchingIds,
  viewerUserId,
  communityId,
}: {
  filter?: QuestionFilter;
  matchingIds?: string[];
  viewerUserId?: string;
  communityId?: string;
}): Prisma.QuestionWhereInput {
  const conditions: Prisma.QuestionWhereInput[] = [];

  if (communityId !== undefined) {
    conditions.push({ communityId });
  }

  if (filter === "answered") {
    conditions.push({ answers: { some: {} } });
  } else if (filter === "unanswered") {
    conditions.push({ answers: { none: {} } });
  } else if (filter === "mine") {
    // Always enforce server-authenticated viewerUserId; never accept client authorId.
    conditions.push({ authorId: viewerUserId ?? "__unauthenticated__" });
  }

  if (matchingIds !== undefined) {
    conditions.push({ id: { in: matchingIds } });
  }

  if (conditions.length === 0) return {};
  if (conditions.length === 1) return conditions[0];
  return { AND: conditions };
}

export function buildQuestionOrderBy(
  sort: QuestionSort = "newest",
): Prisma.QuestionOrderByWithRelationInput[] {
  if (sort === "votes") {
    return [
      { votes: { _count: "desc" } },
      { createdAt: "desc" },
      { id: "desc" },
    ];
  }

  if (sort === "answers") {
    return [
      { answers: { _count: "desc" } },
      { createdAt: "desc" },
      { id: "desc" },
    ];
  }

  return [{ createdAt: "desc" }, { id: "desc" }];
}

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});

export function formatQuestionDate(date: Date): string {
  return dateFormatter.format(date);
}

export function mapQuestionRecord(row: QuestionDatabaseRow): QuestionItem {
  return {
    id: row.id,
    content: row.content,
    tags: [...row.tags],
    author: {
      username: row.author.username,
    },
    community: row.community
      ? {
          id: row.community.id,
          slug: row.community.slug,
          name: row.community.name,
        }
      : null,
    status: row.status,
    viewCount: row.viewCount,
    answersCount: row._count.answers,
    votesCount: row._count.votes,
    hasUpvoted: Boolean(row.votes && row.votes.length > 0),
    createdAtIso: row.createdAt.toISOString(),
    postedAtLabel: formatQuestionDate(row.createdAt),
  };
}

export function buildQuestionsUrl({
  query = "",
  filter = "all",
  sort = "newest",
  page = 1,
}: {
  query?: string;
  filter?: QuestionFilter;
  sort?: QuestionSort;
  page?: number;
}): string {
  const params = new URLSearchParams();
  const trimmed = query.trim();
  if (trimmed.length > 0) params.set("q", trimmed);
  if (filter !== "all") params.set("filter", filter);
  if (sort !== "newest") params.set("sort", sort);
  if (page > 1) params.set("page", String(page));

  const qs = params.toString();
  return qs.length > 0 ? `/questions?${qs}` : "/questions";
}
