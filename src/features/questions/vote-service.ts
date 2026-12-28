import { Prisma } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import {
  toggleAnswerVoteSchema,
  toggleQuestionVoteSchema,
} from "./validation";

export type ToggleVoteServiceResult =
  | {
      success: true;
      questionId: string;
      hasUpvoted: boolean;
      votesCount: number;
    }
  | {
      success: false;
      code:
        | "unauthorized"
        | "validation_error"
        | "not_found"
        | "database_error";
      message: string;
    };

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

export async function toggleQuestionVoteForUser(
  input: unknown,
): Promise<ToggleVoteServiceResult> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      success: false,
      code: "unauthorized",
      message: "You must be logged in to vote.",
    };
  }

  const parsed = toggleQuestionVoteSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      code: "validation_error",
      message: "Invalid question reference.",
    };
  }

  const { questionId } = parsed.data;

  try {
    const txResult = await prisma.$transaction(async (tx) => {
      const question = await tx.question.findUnique({
        where: { id: questionId },
        select: { id: true },
      });

      if (!question) {
        return { kind: "not_found" as const };
      }

      // Always derive voter userId from authenticated session, never client input.
      const existing = await tx.questionVote.findUnique({
        where: {
          questionId_userId: { questionId, userId: user.id },
        },
        select: { id: true },
      });

      let hasUpvoted: boolean;
      if (existing) {
        await tx.questionVote.delete({ where: { id: existing.id } });
        hasUpvoted = false;
      } else {
        await tx.questionVote.create({
          data: { questionId, userId: user.id },
        });
        hasUpvoted = true;
      }

      const votesCount = await tx.questionVote.count({ where: { questionId } });
      return { kind: "ok" as const, hasUpvoted, votesCount };
    });

    if (txResult.kind === "not_found") {
      return {
        success: false,
        code: "not_found",
        message: "Question not found.",
      };
    }

    return {
      success: true,
      questionId,
      hasUpvoted: txResult.hasUpvoted,
      votesCount: txResult.votesCount,
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const votesCount = await prisma.questionVote.count({
        where: { questionId },
      });
      return { success: true, questionId, hasUpvoted: true, votesCount };
    }

    logSanitizedError("question-vote", error);
    return {
      success: false,
      code: "database_error",
      message: "Unable to update your vote right now.",
    };
  }
}

export async function toggleAnswerVoteForUser(
  input: unknown,
): Promise<ToggleVoteServiceResult> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      success: false,
      code: "unauthorized",
      message: "You must be logged in to vote.",
    };
  }

  const parsed = toggleAnswerVoteSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      code: "validation_error",
      message: "Invalid answer reference.",
    };
  }

  const { answerId } = parsed.data;

  try {
    const txResult = await prisma.$transaction(async (tx) => {
      const answer = await tx.answer.findUnique({
        where: { id: answerId },
        select: { id: true, questionId: true },
      });

      if (!answer) {
        return { kind: "not_found" as const };
      }

      // Always derive voter userId from authenticated session, never client input.
      const existing = await tx.answerVote.findUnique({
        where: {
          answerId_userId: { answerId, userId: user.id },
        },
        select: { id: true },
      });

      let hasUpvoted: boolean;
      if (existing) {
        await tx.answerVote.delete({ where: { id: existing.id } });
        hasUpvoted = false;
      } else {
        await tx.answerVote.create({
          data: { answerId, userId: user.id },
        });
        hasUpvoted = true;
      }

      const votesCount = await tx.answerVote.count({ where: { answerId } });
      return {
        kind: "ok" as const,
        questionId: answer.questionId,
        hasUpvoted,
        votesCount,
      };
    });

    if (txResult.kind === "not_found") {
      return {
        success: false,
        code: "not_found",
        message: "Answer not found.",
      };
    }

    return {
      success: true,
      questionId: txResult.questionId,
      hasUpvoted: txResult.hasUpvoted,
      votesCount: txResult.votesCount,
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const answer = await prisma.answer.findUnique({
        where: { id: answerId },
        select: { questionId: true },
      });
      if (answer) {
        const votesCount = await prisma.answerVote.count({
          where: { answerId },
        });
        return {
          success: true,
          questionId: answer.questionId,
          hasUpvoted: true,
          votesCount,
        };
      }
    }

    logSanitizedError("answer-vote", error);
    return {
      success: false,
      code: "database_error",
      message: "Unable to update your vote right now.",
    };
  }
}
