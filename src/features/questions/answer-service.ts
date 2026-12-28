import type { AuthenticatedUser } from "@/lib/auth/session";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import {
  createAnswerSchema,
  toggleAcceptedAnswerSchema,
} from "./validation";

export type AnswerFieldErrors = Record<string, string[] | undefined>;

export type CreateAnswerServiceResult =
  | { success: true; answerId: string; questionId: string }
  | {
      success: false;
      code:
        | "unauthorized"
        | "validation_error"
        | "not_found"
        | "database_error";
      message: string;
      fieldErrors?: AnswerFieldErrors;
    };

export type ToggleAcceptedAnswerServiceResult =
  | { success: true; questionId: string; status: "OPEN" | "SOLVED" }
  | {
      success: false;
      code:
        | "unauthorized"
        | "forbidden"
        | "validation_error"
        | "not_found"
        | "database_error";
      message: string;
    };

export interface CreateAnswerDeps {
  getUser: () => Promise<Pick<AuthenticatedUser, "id"> | null>;
  findQuestion: (id: string) => Promise<{ id: string } | null>;
  createAnswer: (data: {
    questionId: string;
    authorId: string;
    content: string;
    isAccepted: false;
  }) => Promise<{ id: string }>;
}

const defaultCreateDeps: CreateAnswerDeps = {
  getUser: getCurrentUser,
  findQuestion: (id) =>
    prisma.question.findUnique({ where: { id }, select: { id: true } }),
  createAnswer: (data) =>
    prisma.answer.create({ data, select: { id: true } }),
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

export async function createAnswerForUser(
  input: unknown,
  deps: CreateAnswerDeps = defaultCreateDeps,
): Promise<CreateAnswerServiceResult> {
  const user = await deps.getUser();
  if (!user) {
    return {
      success: false,
      code: "unauthorized",
      message: "You must be logged in to post an answer.",
    };
  }

  const parsed = createAnswerSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      code: "validation_error",
      message: "Please review your answer and try again.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const question = await deps.findQuestion(parsed.data.questionId);
    if (!question) {
      return {
        success: false,
        code: "not_found",
        message: "This question no longer exists.",
      };
    }

    // Always derive authorId from the authenticated user and default isAccepted to false.
    // Posting an ordinary answer never marks the question as SOLVED.
    const answer = await deps.createAnswer({
      questionId: question.id,
      authorId: user.id,
      content: parsed.data.content,
      isAccepted: false,
    });

    return {
      success: true,
      answerId: answer.id,
      questionId: question.id,
    };
  } catch (error) {
    logSanitizedError("answers-create", error);
    return {
      success: false,
      code: "database_error",
      message: "Unable to post your answer right now. Please try again.",
    };
  }
}

export async function toggleAcceptedAnswerForUser(
  input: unknown,
): Promise<ToggleAcceptedAnswerServiceResult> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      success: false,
      code: "unauthorized",
      message: "You must be logged in to manage accepted answers.",
    };
  }

  const parsed = toggleAcceptedAnswerSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      code: "validation_error",
      message: "Invalid answer selection.",
    };
  }

  const { questionId, answerId, accept } = parsed.data;

  try {
    const txResult = await prisma.$transaction(async (tx) => {
      const question = await tx.question.findUnique({
        where: { id: questionId },
        select: { id: true, authorId: true },
      });

      if (!question) {
        return { kind: "not_found" as const, message: "Question not found." };
      }

      if (question.authorId !== user.id) {
        return {
          kind: "forbidden" as const,
          message: "Only the question author can accept an answer.",
        };
      }

      const targetAnswer = await tx.answer.findFirst({
        where: { id: answerId, questionId },
        select: { id: true },
      });

      if (!targetAnswer) {
        return {
          kind: "not_found" as const,
          message: "Answer not found for this question.",
        };
      }

      if (accept) {
        // Clear any previously accepted answer first to satisfy the partial unique index.
        await tx.answer.updateMany({
          where: { questionId, isAccepted: true, id: { not: answerId } },
          data: { isAccepted: false },
        });
        await tx.answer.update({
          where: { id: answerId },
          data: { isAccepted: true },
        });
        await tx.question.update({
          where: { id: questionId },
          data: { status: "SOLVED" },
        });
        return { kind: "ok" as const, status: "SOLVED" as const };
      }

      await tx.answer.update({
        where: { id: answerId },
        data: { isAccepted: false },
      });
      const acceptedCount = await tx.answer.count({
        where: { questionId, isAccepted: true },
      });
      const nextStatus = acceptedCount > 0 ? "SOLVED" : "OPEN";
      await tx.question.update({
        where: { id: questionId },
        data: { status: nextStatus },
      });
      return { kind: "ok" as const, status: nextStatus as "OPEN" | "SOLVED" };
    });

    if (txResult.kind !== "ok") {
      return {
        success: false,
        code: txResult.kind,
        message: txResult.message,
      };
    }

    return {
      success: true,
      questionId,
      status: txResult.status,
    };
  } catch (error) {
    logSanitizedError("answers-accept", error);
    return {
      success: false,
      code: "database_error",
      message: "Unable to update the accepted answer right now.",
    };
  }
}
