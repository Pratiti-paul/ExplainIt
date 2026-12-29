import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import type { CommunityFieldErrors } from "./service";
import {
  deleteCommunitySchema,
  manageCommunityMemberSchema,
  moderateCommunityQuestionSchema,
  transferOwnershipSchema,
  updateCommunityGuidelinesSchema,
  updateCommunitySchema,
} from "./validation";

export type ManagementErrorCode =
  | "unauthorized"
  | "forbidden"
  | "validation_error"
  | "not_found"
  | "conflict"
  | "database_error";

export type ManagementServiceResult<T extends object = object> =
  | ({ success: true; slug: string } & T)
  | {
      success: false;
      code: ManagementErrorCode;
      message: string;
      fieldErrors?: CommunityFieldErrors;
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

async function lockAndVerifyOwner(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  communityId: string,
  userId: string,
): Promise<
  | { ok: true; slug: string; actorMembershipId: string }
  | { ok: false; code: "not_found" | "forbidden"; message: string }
> {
  const locked = await tx.$queryRaw<{ id: string; slug: string }[]>`
    SELECT "id", "slug"
    FROM "Community"
    WHERE "id" = ${communityId}
    FOR UPDATE
  `;
  const community = locked[0];
  if (!community) {
    return { ok: false, code: "not_found", message: "Community not found." };
  }

  const actor = await tx.communityMember.findUnique({
    where: {
      communityId_userId: { communityId, userId },
    },
    select: { id: true, role: true },
  });

  if (!actor || actor.role !== "OWNER") {
    return {
      ok: false,
      code: "forbidden",
      message: "Only community owners can perform this action.",
    };
  }

  return { ok: true, slug: community.slug, actorMembershipId: actor.id };
}

export async function updateCommunityDetailsForUser(
  input: unknown,
): Promise<ManagementServiceResult> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      success: false,
      code: "unauthorized",
      message: "You must be logged in to edit this community.",
    };
  }

  const parsed = updateCommunitySchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      code: "validation_error",
      message: "Please review the highlighted fields and try again.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { communityId, name, description, category, tags } = parsed.data;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const auth = await lockAndVerifyOwner(tx, communityId, user.id);
      if (!auth.ok) return auth;

      // Preserve the existing slug to keep all links and URLs stable.
      await tx.community.update({
        where: { id: communityId },
        data: { name, description, category, tags },
        select: { id: true },
      });

      return { ok: true as const, slug: auth.slug };
    });

    if (!result.ok) {
      return { success: false, code: result.code, message: result.message };
    }

    return { success: true, slug: result.slug };
  } catch (error) {
    logSanitizedError("communities-update", error);
    return {
      success: false,
      code: "database_error",
      message: "Unable to save community settings right now.",
    };
  }
}

export async function updateCommunityGuidelinesForUser(
  input: unknown,
): Promise<ManagementServiceResult> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      success: false,
      code: "unauthorized",
      message: "You must be logged in to update guidelines.",
    };
  }

  const parsed = updateCommunityGuidelinesSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      code: "validation_error",
      message: "Guidelines cannot contain empty entries.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { communityId, guidelines } = parsed.data;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const auth = await lockAndVerifyOwner(tx, communityId, user.id);
      if (!auth.ok) return auth;

      await tx.community.update({
        where: { id: communityId },
        data: { guidelines },
        select: { id: true },
      });

      return { ok: true as const, slug: auth.slug };
    });

    if (!result.ok) {
      return { success: false, code: result.code, message: result.message };
    }

    return { success: true, slug: result.slug };
  } catch (error) {
    logSanitizedError("communities-guidelines", error);
    return {
      success: false,
      code: "database_error",
      message: "Unable to save community guidelines right now.",
    };
  }
}

export async function promoteCommunityMemberForUser(
  input: unknown,
): Promise<ManagementServiceResult> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      success: false,
      code: "unauthorized",
      message: "You must be logged in to manage members.",
    };
  }

  const parsed = manageCommunityMemberSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      code: "validation_error",
      message: "Invalid member selection.",
    };
  }

  const { communityId, memberId } = parsed.data;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const auth = await lockAndVerifyOwner(tx, communityId, user.id);
      if (!auth.ok) return auth;

      const target = await tx.communityMember.findFirst({
        where: { id: memberId, communityId },
        select: { id: true, role: true },
      });

      if (!target) {
        return {
          ok: false as const,
          code: "not_found" as const,
          message: "Member not found in this community.",
        };
      }

      if (target.role !== "OWNER") {
        await tx.communityMember.update({
          where: { id: target.id },
          data: { role: "OWNER" },
        });
      }

      return { ok: true as const, slug: auth.slug };
    });

    if (!result.ok) {
      return { success: false, code: result.code, message: result.message };
    }

    return { success: true, slug: result.slug };
  } catch (error) {
    logSanitizedError("communities-promote-member", error);
    return {
      success: false,
      code: "database_error",
      message: "Unable to promote this member right now.",
    };
  }
}

export async function removeCommunityMemberForUser(
  input: unknown,
): Promise<ManagementServiceResult> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      success: false,
      code: "unauthorized",
      message: "You must be logged in to manage members.",
    };
  }

  const parsed = manageCommunityMemberSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      code: "validation_error",
      message: "Invalid member selection.",
    };
  }

  const { communityId, memberId } = parsed.data;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const auth = await lockAndVerifyOwner(tx, communityId, user.id);
      if (!auth.ok) return auth;

      const target = await tx.communityMember.findFirst({
        where: { id: memberId, communityId },
        select: { id: true, userId: true, role: true },
      });

      if (!target) {
        return {
          ok: false as const,
          code: "not_found" as const,
          message: "Member not found in this community.",
        };
      }

      if (target.userId === user.id) {
        return {
          ok: false as const,
          code: "conflict" as const,
          message:
            "Owners cannot remove themselves here. Use Leave Community or transfer ownership first.",
        };
      }

      if (target.role === "OWNER") {
        return {
          ok: false as const,
          code: "conflict" as const,
          message:
            "Cannot remove another owner directly. Transfer ownership appropriately first.",
        };
      }

      await tx.communityMember.delete({ where: { id: target.id } });
      return { ok: true as const, slug: auth.slug };
    });

    if (!result.ok) {
      return { success: false, code: result.code, message: result.message };
    }

    return { success: true, slug: result.slug };
  } catch (error) {
    logSanitizedError("communities-remove-member", error);
    return {
      success: false,
      code: "database_error",
      message: "Unable to remove this member right now.",
    };
  }
}

export async function transferCommunityOwnershipForUser(
  input: unknown,
): Promise<ManagementServiceResult<{ retainedOwnership: boolean }>> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      success: false,
      code: "unauthorized",
      message: "You must be logged in to transfer ownership.",
    };
  }

  const parsed = transferOwnershipSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      code: "validation_error",
      message: "Please select a valid community member.",
    };
  }

  const { communityId, targetMemberId, retainOwnership } = parsed.data;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const auth = await lockAndVerifyOwner(tx, communityId, user.id);
      if (!auth.ok) return auth;

      const target = await tx.communityMember.findFirst({
        where: { id: targetMemberId, communityId },
        select: { id: true, userId: true, role: true },
      });

      if (!target) {
        return {
          ok: false as const,
          code: "validation_error" as const,
          message: "Ownership can only be transferred to an existing member.",
        };
      }

      if (target.userId === user.id) {
        return {
          ok: false as const,
          code: "validation_error" as const,
          message: "Choose a different member to transfer ownership to.",
        };
      }

      // Promote target first so the community always has an active OWNER.
      await tx.communityMember.update({
        where: { id: target.id },
        data: { role: "OWNER" },
      });

      if (!retainOwnership) {
        await tx.communityMember.update({
          where: { id: auth.actorMembershipId },
          data: { role: "MEMBER" },
        });
      }

      return {
        ok: true as const,
        slug: auth.slug,
        retainedOwnership: retainOwnership,
      };
    });

    if (!result.ok) {
      return { success: false, code: result.code, message: result.message };
    }

    return {
      success: true,
      slug: result.slug,
      retainedOwnership: result.retainedOwnership,
    };
  } catch (error) {
    logSanitizedError("communities-transfer-ownership", error);
    return {
      success: false,
      code: "database_error",
      message: "Unable to transfer ownership right now.",
    };
  }
}

export async function removeQuestionFromCommunityForUser(
  input: unknown,
): Promise<ManagementServiceResult<{ questionId: string }>> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      success: false,
      code: "unauthorized",
      message: "You must be logged in to moderate questions.",
    };
  }

  const parsed = moderateCommunityQuestionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      code: "validation_error",
      message: "Invalid moderation request.",
    };
  }

  const { communityId, questionId } = parsed.data;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const auth = await lockAndVerifyOwner(tx, communityId, user.id);
      if (!auth.ok) return auth;

      const question = await tx.question.findFirst({
        where: { id: questionId, communityId },
        select: { id: true },
      });

      if (!question) {
        return {
          ok: false as const,
          code: "not_found" as const,
          message: "Question not found in this community.",
        };
      }

      // CRITICAL: Never delete the Question, Answer, or Vote rows.
      // Detach to global (communityId = null) and track removal for restore/audit.
      await tx.question.update({
        where: { id: question.id },
        data: {
          communityId: null,
          removedFromCommunityId: communityId,
          removedFromCommunityAt: new Date(),
        },
        select: { id: true },
      });

      return { ok: true as const, slug: auth.slug, questionId: question.id };
    });

    if (!result.ok) {
      return { success: false, code: result.code, message: result.message };
    }

    return {
      success: true,
      slug: result.slug,
      questionId: result.questionId,
    };
  } catch (error) {
    logSanitizedError("communities-remove-question", error);
    return {
      success: false,
      code: "database_error",
      message: "Unable to remove this question from the community right now.",
    };
  }
}

export async function restoreQuestionToCommunityForUser(
  input: unknown,
): Promise<ManagementServiceResult<{ questionId: string }>> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      success: false,
      code: "unauthorized",
      message: "You must be logged in to moderate questions.",
    };
  }

  const parsed = moderateCommunityQuestionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      code: "validation_error",
      message: "Invalid restore request.",
    };
  }

  const { communityId, questionId } = parsed.data;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const auth = await lockAndVerifyOwner(tx, communityId, user.id);
      if (!auth.ok) return auth;

      const question = await tx.question.findFirst({
        where: {
          id: questionId,
          removedFromCommunityId: communityId,
          communityId: null,
        },
        select: { id: true },
      });

      if (!question) {
        return {
          ok: false as const,
          code: "not_found" as const,
          message:
            "This question is not available to restore into this community.",
        };
      }

      await tx.question.update({
        where: { id: question.id },
        data: {
          communityId,
          removedFromCommunityId: null,
          removedFromCommunityAt: null,
        },
        select: { id: true },
      });

      return { ok: true as const, slug: auth.slug, questionId: question.id };
    });

    if (!result.ok) {
      return { success: false, code: result.code, message: result.message };
    }

    return {
      success: true,
      slug: result.slug,
      questionId: result.questionId,
    };
  } catch (error) {
    logSanitizedError("communities-restore-question", error);
    return {
      success: false,
      code: "database_error",
      message: "Unable to restore this question right now.",
    };
  }
}

export async function deleteCommunityForUser(
  input: unknown,
): Promise<ManagementServiceResult> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      success: false,
      code: "unauthorized",
      message: "You must be logged in to delete this community.",
    };
  }

  const parsed = deleteCommunitySchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      code: "validation_error",
      message: "Invalid community identifier.",
    };
  }

  const { communityId } = parsed.data;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const auth = await lockAndVerifyOwner(tx, communityId, user.id);
      if (!auth.ok) return auth;

      // PostgreSQL foreign keys handle memberships (CASCADE) and
      // questions/removedQuestions (SET NULL), preserving all Q/A/votes globally.
      await tx.community.delete({ where: { id: communityId } });

      return { ok: true as const, slug: auth.slug };
    });

    if (!result.ok) {
      return { success: false, code: result.code, message: result.message };
    }

    return { success: true, slug: result.slug };
  } catch (error) {
    logSanitizedError("communities-delete", error);
    return {
      success: false,
      code: "database_error",
      message: "Unable to delete this community right now.",
    };
  }
}
