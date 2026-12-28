import type { AuthenticatedUser } from "@/lib/auth/session";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { createQuestionSchema } from "./validation";

export type QuestionFieldErrors = Record<string, string[] | undefined>;

export type CreateQuestionServiceResult =
  | { success: true; questionId: string }
  | {
      success: false;
      code: "unauthorized" | "validation_error" | "database_error";
      message: string;
      fieldErrors?: QuestionFieldErrors;
    };

export interface CreateQuestionData {
  content: string;
  tags: string[];
  authorId: string;
  status: "OPEN";
  viewCount: number;
}

export interface CreateQuestionDeps {
  getUser: () => Promise<Pick<AuthenticatedUser, "id"> | null>;
  createRecord: (data: CreateQuestionData) => Promise<{ id: string }>;
}

const defaultDeps: CreateQuestionDeps = {
  getUser: getCurrentUser,
  createRecord: async (data) =>
    prisma.question.create({
      data,
      select: { id: true },
    }),
};

export async function createQuestionForUser(
  input: unknown,
  deps: CreateQuestionDeps = defaultDeps,
): Promise<CreateQuestionServiceResult> {
  const user = await deps.getUser();
  if (!user) {
    return {
      success: false,
      code: "unauthorized",
      message: "You must be logged in to post a question.",
    };
  }

  const parsed = createQuestionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      code: "validation_error",
      message: "Please review the highlighted fields and try again.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    // Always derive authorId from the authenticated session/DB lookup, never client input.
    const created = await deps.createRecord({
      content: parsed.data.content,
      tags: parsed.data.tags,
      authorId: user.id,
      status: "OPEN",
      viewCount: 0,
    });

    return {
      success: true,
      questionId: created.id,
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
    console.error("[questions-create] Failed to create question:", {
      name: errorName,
      code: errorCode,
      message: errorMessage,
    });
    return {
      success: false,
      code: "database_error",
      message: "Unable to publish your question right now. Please try again.",
    };
  }
}
