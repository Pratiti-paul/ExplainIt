const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type PromotionRole = "STUDENT" | "INSTRUCTOR";

export interface PromotionUserRecord {
  id: string;
  role: PromotionRole;
}

export interface PromoteInstructorPrismaLike {
  user: {
    findMany(args: {
      where: {
        email: {
          equals: string;
          mode: "insensitive";
        };
      };
      select: {
        id: true;
        role: true;
      };
      take: number;
    }): Promise<PromotionUserRecord[]>;
    update(args: {
      where: { id: string };
      data: { role: "INSTRUCTOR" };
      select: { id: true; role: true };
    }): Promise<PromotionUserRecord>;
  };
}

export interface PromoteInstructorResult {
  status: "promoted" | "already_instructor";
  promoted: boolean;
}

/**
 * Resolves and validates COURSE_INSTRUCTOR_EMAIL from the environment.
 * Fails strictly when missing, blank, or malformed.
 */
export function resolvePromotionEmail(
  env: Record<string, string | undefined>,
): string {
  const normalized = env.COURSE_INSTRUCTOR_EMAIL?.trim().toLowerCase() ?? "";
  if (!normalized) {
    throw new Error(
      "Missing COURSE_INSTRUCTOR_EMAIL environment variable. Set it to the email of the existing account to promote.",
    );
  }
  if (!EMAIL_PATTERN.test(normalized)) {
    throw new Error(
      "Invalid COURSE_INSTRUCTOR_EMAIL format. Provide a valid email address matching exactly one existing account.",
    );
  }
  return normalized;
}

/**
 * Safely and idempotently promotes exactly one existing user matching
 * COURSE_INSTRUCTOR_EMAIL to the INSTRUCTOR role.
 *
 * - Never creates a user.
 * - Fails safely when zero or multiple users match.
 * - Does not return or log personal account information or secrets.
 */
export async function promoteConfiguredInstructor({
  prisma,
  env,
}: {
  prisma: PromoteInstructorPrismaLike;
  env: Record<string, string | undefined>;
}): Promise<PromoteInstructorResult> {
  const targetEmail = resolvePromotionEmail(env);

  const matches = await prisma.user.findMany({
    where: {
      email: {
        equals: targetEmail,
        mode: "insensitive",
      },
    },
    select: {
      id: true,
      role: true,
    },
    take: 2,
  });

  if (matches.length === 0) {
    throw new Error(
      "No existing user account matches COURSE_INSTRUCTOR_EMAIL. No account was created or promoted.",
    );
  }

  if (matches.length > 1) {
    throw new Error(
      "Multiple accounts matched COURSE_INSTRUCTOR_EMAIL ambiguously. No account was promoted.",
    );
  }

  const target = matches[0];
  if (target.role === "INSTRUCTOR") {
    return { status: "already_instructor", promoted: false };
  }

  await prisma.user.update({
    where: { id: target.id },
    data: { role: "INSTRUCTOR" },
    select: { id: true, role: true },
  });

  return { status: "promoted", promoted: true };
}
