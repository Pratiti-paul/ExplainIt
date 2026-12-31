import { prisma } from "@/lib/prisma";
import {
  buildActivitySeries,
  mergeRecentActivity,
  truncatePreview,
} from "./activity-utils";
import type {
  DashboardActivityEvent,
  DashboardData,
  RecentActivityItem,
} from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Loads real per-user analytics from Neon PostgreSQL for /dashboard.
 * Fields without backing tables yet (course enrolment, badges/certificates)
 * intentionally stay null/empty rather than returning fabricated values.
 */
export async function getDashboardData(
  userId: string,
  now: Date = new Date(),
): Promise<DashboardData> {
  const windowStart = new Date(now.getTime() - 28 * DAY_MS);

  try {
    const [
      coursesEnrolled,
      questionsAsked,
      answersContributed,
      communitiesJoined,
      recentQuestions,
      recentAnswers,
      recentMemberships,
      windowQuestions,
      windowAnswers,
      windowMemberships,
    ] = await Promise.all([
      prisma.enrollment.count({
        where: { userId, course: { isPublished: true } },
      }),
      prisma.question.count({ where: { authorId: userId } }),
      prisma.answer.count({ where: { authorId: userId } }),
      prisma.communityMember.count({ where: { userId } }),
      prisma.question.findMany({
        where: { authorId: userId },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          content: true,
          status: true,
          createdAt: true,
          _count: { select: { answers: true } },
        },
      }),
      prisma.answer.findMany({
        where: { authorId: userId },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          content: true,
          questionId: true,
          isAccepted: true,
          createdAt: true,
          question: {
            select: { content: true },
          },
        },
      }),
      prisma.communityMember.findMany({
        where: { userId },
        orderBy: { joinedAt: "desc" },
        take: 5,
        select: {
          id: true,
          joinedAt: true,
          role: true,
          community: {
            select: { name: true, slug: true, category: true },
          },
        },
      }),
      prisma.question.findMany({
        where: { authorId: userId, createdAt: { gte: windowStart } },
        select: { createdAt: true },
      }),
      prisma.answer.findMany({
        where: { authorId: userId, createdAt: { gte: windowStart } },
        select: { createdAt: true },
      }),
      prisma.communityMember.findMany({
        where: { userId, joinedAt: { gte: windowStart } },
        select: { joinedAt: true },
      }),
    ]);

    const activityEvents: DashboardActivityEvent[] = [
      ...windowQuestions.map((row) => ({
        kind: "question" as const,
        createdAt: row.createdAt,
      })),
      ...windowAnswers.map((row) => ({
        kind: "answer" as const,
        createdAt: row.createdAt,
      })),
      ...windowMemberships.map((row) => ({
        kind: "community" as const,
        createdAt: row.joinedAt,
      })),
    ];

    const recentItems: RecentActivityItem[] = [
      ...recentQuestions.map((row) => ({
        id: `q-${row.id}`,
        kind: "question" as const,
        title: truncatePreview(row.content, 88) || "Question posted",
        subtitle:
          row.status === "SOLVED"
            ? `Solved · ${row._count.answers} ${row._count.answers === 1 ? "answer" : "answers"}`
            : `${row._count.answers} ${row._count.answers === 1 ? "answer" : "answers"}`,
        href: `/questions/${row.id}`,
        createdAt: row.createdAt,
      })),
      ...recentAnswers.map((row) => ({
        id: `a-${row.id}`,
        kind: "answer" as const,
        title: truncatePreview(row.content, 88) || "Answer contributed",
        subtitle: row.isAccepted
          ? `Accepted answer on "${truncatePreview(row.question.content, 48)}"`
          : `Answer on "${truncatePreview(row.question.content, 48)}"`,
        href: `/questions/${row.questionId}`,
        createdAt: row.createdAt,
      })),
      ...recentMemberships.map((row) => ({
        id: `c-${row.id}`,
        kind: "community" as const,
        title: `Joined ${row.community.name}`,
        subtitle: `${row.community.category}${row.role === "OWNER" ? " · Owner" : ""}`,
        href: `/communities/${row.community.slug}`,
        createdAt: row.joinedAt,
      })),
    ];

    return {
      stats: {
        coursesEnrolled,
        questionsAsked,
        answersContributed,
        communitiesJoined,
      },
      activity: buildActivitySeries(activityEvents, now),
      recentActivity: mergeRecentActivity(recentItems, 6),
      hasLoadError: false,
    };
  } catch (error) {
    console.error("[dashboard-load]", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return {
      stats: {
        coursesEnrolled: null,
        questionsAsked: null,
        answersContributed: null,
        communitiesJoined: null,
      },
      activity: buildActivitySeries([], now),
      recentActivity: [],
      hasLoadError: true,
    };
  }
}
