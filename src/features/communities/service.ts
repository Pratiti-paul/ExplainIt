import { Prisma } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { pickAvailableSlug } from "./query-helpers";
import type { CommunityMemberRole } from "./types";
import {
  communityMembershipSchema,
  createCommunitySchema,
  slugifyCommunityName,
} from "./validation";

export type CommunityFieldErrors = Record<string, string[] | undefined>;

export type CreateCommunityServiceResult =
  | { success: true; communityId: string; slug: string }
  | {
      success: false;
      code: "unauthorized" | "validation_error" | "database_error";
      message: string;
      fieldErrors?: CommunityFieldErrors;
    };

export type MembershipServiceResult =
  | {
      success: true;
      communityId: string;
      slug: string;
      isMember: boolean;
      role: CommunityMemberRole | null;
      memberCount: number;
    }
  | {
      success: false;
      code:
        | "unauthorized"
        | "validation_error"
        | "not_found"
        | "sole_owner"
        | "database_error";
      message: string;
    };

const MAX_SLUG_RETRIES = 5;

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

export async function createCommunityForUser(
  input: unknown,
): Promise<CreateCommunityServiceResult> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      success: false,
      code: "unauthorized",
      message: "You must be logged in to create a community.",
    };
  }

  const parsed = createCommunitySchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      code: "validation_error",
      message: "Please review the highlighted fields and try again.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const baseSlug = slugifyCommunityName(parsed.data.name);

  for (let attempt = 0; attempt < MAX_SLUG_RETRIES; attempt += 1) {
    try {
      const created = await prisma.$transaction(async (tx) => {
        const existingRows = await tx.community.findMany({
          where: {
            OR: [
              { slug: baseSlug },
              { slug: { startsWith: `${baseSlug}-` } },
            ],
          },
          select: { slug: true },
        });
        const takenSlugs = new Set(existingRows.map((row) => row.slug));
        const slug = pickAvailableSlug(baseSlug, takenSlugs);

        // Always derive createdById from the authenticated session, never client input.
        const community = await tx.community.create({
          data: {
            name: parsed.data.name,
            slug,
            description: parsed.data.description,
            category: parsed.data.category,
            tags: parsed.data.tags,
            createdById: user.id,
          },
          select: { id: true, slug: true },
        });

        await tx.communityMember.create({
          data: {
            communityId: community.id,
            userId: user.id,
            role: "OWNER",
          },
        });

        return community;
      });

      return {
        success: true,
        communityId: created.id,
        slug: created.slug,
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002" &&
        attempt < MAX_SLUG_RETRIES - 1
      ) {
        continue;
      }

      logSanitizedError("communities-create", error);
      return {
        success: false,
        code: "database_error",
        message: "Unable to create this community right now. Please try again.",
      };
    }
  }

  return {
    success: false,
    code: "database_error",
    message: "Unable to generate a unique community URL. Please try again.",
  };
}

export async function joinCommunityForUser(
  input: unknown,
): Promise<MembershipServiceResult> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      success: false,
      code: "unauthorized",
      message: "You must be logged in to join a community.",
    };
  }

  const parsed = communityMembershipSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      code: "validation_error",
      message: "Invalid community reference.",
    };
  }

  const { communityId } = parsed.data;

  try {
    const txResult = await prisma.$transaction(async (tx) => {
      const community = await tx.community.findUnique({
        where: { id: communityId },
        select: { id: true, slug: true },
      });
      if (!community) {
        return { kind: "not_found" as const };
      }

      const existing = await tx.communityMember.findUnique({
        where: {
          communityId_userId: { communityId, userId: user.id },
        },
        select: { role: true },
      });

      let role: CommunityMemberRole;
      if (existing) {
        role = existing.role;
      } else {
        await tx.communityMember.create({
          data: {
            communityId,
            userId: user.id,
            role: "MEMBER",
          },
        });
        role = "MEMBER";
      }

      const memberCount = await tx.communityMember.count({
        where: { communityId },
      });

      return {
        kind: "ok" as const,
        slug: community.slug,
        role,
        memberCount,
      };
    });

    if (txResult.kind === "not_found") {
      return {
        success: false,
        code: "not_found",
        message: "Community not found.",
      };
    }

    return {
      success: true,
      communityId,
      slug: txResult.slug,
      isMember: true,
      role: txResult.role,
      memberCount: txResult.memberCount,
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const [community, membership, memberCount] = await Promise.all([
        prisma.community.findUnique({
          where: { id: communityId },
          select: { slug: true },
        }),
        prisma.communityMember.findUnique({
          where: { communityId_userId: { communityId, userId: user.id } },
          select: { role: true },
        }),
        prisma.communityMember.count({ where: { communityId } }),
      ]);
      if (community && membership) {
        return {
          success: true,
          communityId,
          slug: community.slug,
          isMember: true,
          role: membership.role,
          memberCount,
        };
      }
    }

    logSanitizedError("communities-join", error);
    return {
      success: false,
      code: "database_error",
      message: "Unable to join this community right now. Please try again.",
    };
  }
}

export async function leaveCommunityForUser(
  input: unknown,
): Promise<MembershipServiceResult> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      success: false,
      code: "unauthorized",
      message: "You must be logged in to leave a community.",
    };
  }

  const parsed = communityMembershipSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      code: "validation_error",
      message: "Invalid community reference.",
    };
  }

  const { communityId } = parsed.data;

  try {
    const txResult = await prisma.$transaction(async (tx) => {
      // Lock the parent Community row so concurrent owner-leave attempts serialize safely.
      const locked = await tx.$queryRaw<{ id: string; slug: string }[]>`
        SELECT "id", "slug"
        FROM "Community"
        WHERE "id" = ${communityId}
        FOR UPDATE
      `;
      const community = locked[0];
      if (!community) {
        return { kind: "not_found" as const };
      }

      const existing = await tx.communityMember.findUnique({
        where: {
          communityId_userId: { communityId, userId: user.id },
        },
        select: { id: true, role: true },
      });

      if (!existing) {
        const memberCount = await tx.communityMember.count({
          where: { communityId },
        });
        return {
          kind: "ok" as const,
          slug: community.slug,
          memberCount,
        };
      }

      if (existing.role === "OWNER") {
        const ownerCount = await tx.communityMember.count({
          where: { communityId, role: "OWNER" },
        });
        if (ownerCount <= 1) {
          return {
            kind: "sole_owner" as const,
          };
        }
      }

      await tx.communityMember.delete({
        where: { id: existing.id },
      });

      const memberCount = await tx.communityMember.count({
        where: { communityId },
      });

      return {
        kind: "ok" as const,
        slug: community.slug,
        memberCount,
      };
    });

    if (txResult.kind === "not_found") {
      return {
        success: false,
        code: "not_found",
        message: "Community not found.",
      };
    }

    if (txResult.kind === "sole_owner") {
      return {
        success: false,
        code: "sole_owner",
        message:
          "You are the sole owner of this community and cannot leave without another owner.",
      };
    }

    return {
      success: true,
      communityId,
      slug: txResult.slug,
      isMember: false,
      role: null,
      memberCount: txResult.memberCount,
    };
  } catch (error) {
    logSanitizedError("communities-leave", error);
    return {
      success: false,
      code: "database_error",
      message: "Unable to leave this community right now. Please try again.",
    };
  }
}
