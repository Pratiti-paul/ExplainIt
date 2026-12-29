import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  buildAnswerOrderBy,
  buildQuestionOrderBy,
  buildQuestionWhere,
  escapeLikePattern,
  formatQuestionDate,
  mapAnswerRecord,
  mapQuestionRecord,
  QUESTIONS_MAX_LOADED,
  QUESTIONS_PAGE_SIZE,
  type QuestionDatabaseRow,
  type QuestionFeedQueryOptions,
} from "./feed-query";
import type {
  AnswerItem,
  AnswerSort,
  QuestionCommunityRef,
  QuestionFeedResult,
} from "./types";

export interface QuestionFeedDeps {
  findMatchingIds: (
    normalizedQuery: string,
    communityId?: string,
  ) => Promise<string[]>;
  findQuestions: (args: {
    where: Prisma.QuestionWhereInput;
    orderBy: Prisma.QuestionOrderByWithRelationInput[];
    take: number;
    viewerUserId?: string;
  }) => Promise<QuestionDatabaseRow[]>;
  countQuestions: (where: Prisma.QuestionWhereInput) => Promise<number>;
}

const defaultDeps: QuestionFeedDeps = {
  findMatchingIds: async (normalizedQuery, communityId) => {
    const pattern = `%${escapeLikePattern(normalizedQuery)}%`;
    // Case-insensitive search across question content and PostgreSQL text[] tags.
    // Tagged template parameters guarantee protection against SQL injection.
    const rows = communityId
      ? await prisma.$queryRaw<{ id: string }[]>`
          SELECT "id"
          FROM "Question"
          WHERE "communityId" = ${communityId}
            AND (
              "content" ILIKE ${pattern} ESCAPE '\\'
              OR EXISTS (
                SELECT 1
                FROM unnest("tags") AS tag
                WHERE tag ILIKE ${pattern} ESCAPE '\\'
              )
            )
        `
      : await prisma.$queryRaw<{ id: string }[]>`
          SELECT "id"
          FROM "Question"
          WHERE "content" ILIKE ${pattern} ESCAPE '\\'
             OR EXISTS (
               SELECT 1
               FROM unnest("tags") AS tag
               WHERE tag ILIKE ${pattern} ESCAPE '\\'
             )
        `;
    return rows.map((row) => row.id);
  },
  findQuestions: async ({ where, orderBy, take, viewerUserId }) =>
    prisma.question.findMany({
      where,
      orderBy,
      take,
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
        community: {
          select: {
            id: true,
            slug: true,
            name: true,
          },
        },
        _count: {
          select: {
            answers: true,
            votes: true,
          },
        },
        ...(viewerUserId
          ? {
              votes: {
                where: { userId: viewerUserId },
                select: { id: true },
                take: 1,
              },
            }
          : {}),
      },
    }),
  countQuestions: async (where) => prisma.question.count({ where }),
};

export async function fetchQuestionFeed(
  options: QuestionFeedQueryOptions = {},
  deps: QuestionFeedDeps = defaultDeps,
): Promise<QuestionFeedResult> {
  const query = options.query?.trim() ?? "";
  const filter = options.filter ?? "all";
  const sort = options.sort ?? "newest";
  const page = Math.max(1, options.page ?? 1);
  const take = Math.min(page * QUESTIONS_PAGE_SIZE, QUESTIONS_MAX_LOADED);

  try {
    let matchingIds: string[] | undefined;
    if (query.length > 0) {
      matchingIds = await deps.findMatchingIds(query, options.communityId);
      if (matchingIds.length === 0) {
        return {
          status: "ok",
          questions: [],
          totalCount: 0,
          hasMore: false,
          page,
          pageSize: QUESTIONS_PAGE_SIZE,
        };
      }
    }

    const where = buildQuestionWhere({
      filter,
      matchingIds,
      viewerUserId: options.viewerUserId,
      communityId: options.communityId,
    });
    const orderBy = buildQuestionOrderBy(sort);

    const [rows, totalCount] = await Promise.all([
      deps.findQuestions({
        where,
        orderBy,
        take,
        viewerUserId: options.viewerUserId,
      }),
      deps.countQuestions(where),
    ]);

    return {
      status: "ok",
      questions: rows.map(mapQuestionRecord),
      totalCount,
      hasMore: rows.length < totalCount && take < QUESTIONS_MAX_LOADED,
      page,
      pageSize: QUESTIONS_PAGE_SIZE,
    };
  } catch (error) {
    const errorName = error instanceof Error ? error.name : "UnknownError";
    const errorCode =
      error &&
      typeof error === "object" &&
      "code" in error &&
      typeof error.code === "string"
        ? error.code
        : undefined;
    const errorMessage =
      error instanceof Error ? error.message : "unknown_error";
    console.error("[questions-feed] Failed to load questions:", {
      name: errorName,
      code: errorCode,
      message: errorMessage,
    });

    return {
      status: "error",
      message: "Unable to load questions right now. Please try again shortly.",
    };
  }
}

export interface QuestionDetailRecord {
  id: string;
  content: string;
  tags: string[];
  status: "OPEN" | "SOLVED";
  viewCount: number;
  authorId: string;
  author: { username: string };
  community: QuestionCommunityRef | null;
  createdAtIso: string;
  postedAtLabel: string;
  answersCount: number;
  votesCount: number;
  hasUpvoted: boolean;
  answers: AnswerItem[];
}

export async function fetchQuestionDetail(
  id: string,
  answerSort: AnswerSort = "newest",
  viewerUserId?: string,
): Promise<QuestionDetailRecord | null> {
  const question = await prisma.question.findUnique({
    where: { id },
    select: {
      id: true,
      content: true,
      tags: true,
      status: true,
      viewCount: true,
      authorId: true,
      createdAt: true,
      author: {
        select: {
          username: true,
        },
      },
      community: {
        select: {
          id: true,
          slug: true,
          name: true,
        },
      },
      _count: {
        select: {
          answers: true,
          votes: true,
        },
      },
      ...(viewerUserId
        ? {
            votes: {
              where: { userId: viewerUserId },
              select: { id: true },
              take: 1,
            },
          }
        : {}),
      answers: {
        orderBy: buildAnswerOrderBy(answerSort),
        select: {
          id: true,
          content: true,
          isAccepted: true,
          createdAt: true,
          author: {
            select: {
              username: true,
            },
          },
          _count: {
            select: {
              votes: true,
            },
          },
          ...(viewerUserId
            ? {
                votes: {
                  where: { userId: viewerUserId },
                  select: { id: true },
                  take: 1,
                },
              }
            : {}),
        },
      },
    },
  });

  if (!question) return null;

  return {
    id: question.id,
    content: question.content,
    tags: [...question.tags],
    status: question.status,
    viewCount: question.viewCount,
    authorId: question.authorId,
    author: { username: question.author.username },
    community: question.community
      ? {
          id: question.community.id,
          slug: question.community.slug,
          name: question.community.name,
        }
      : null,
    createdAtIso: question.createdAt.toISOString(),
    postedAtLabel: formatQuestionDate(question.createdAt),
    answersCount: question._count.answers,
    votesCount: question._count.votes,
    hasUpvoted: Boolean(question.votes && question.votes.length > 0),
    answers: question.answers.map(mapAnswerRecord),
  };
}
