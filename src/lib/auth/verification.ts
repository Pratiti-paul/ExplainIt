import {
  EMAIL_VERIFICATION_TOKEN_TTL_MS,
  generateEmailVerificationToken,
  hashToken,
  isTokenExpired,
  type GeneratedToken,
} from "./tokens.ts";

export interface VerificationTokenRecord {
  id: string;
  userId: string;
  expiresAt: Date;
  usedAt: Date | null;
}

export interface VerificationTxLike {
  emailVerificationToken: {
    findUnique(args: {
      where: { tokenHash: string };
      select: { id: true; userId: true; expiresAt: true; usedAt: true };
    }): Promise<VerificationTokenRecord | null>;
    updateMany(args: {
      where: { id: string; usedAt: null; expiresAt: { gt: Date } };
      data: { usedAt: Date };
    }): Promise<{ count: number }>;
    deleteMany(args: {
      where: { userId: string; id?: { not: string } };
    }): Promise<{ count: number }>;
    create(args: {
      data: { userId: string; tokenHash: string; expiresAt: Date };
    }): Promise<unknown>;
  };
  user: {
    update(args: {
      where: { id: string };
      data: { emailVerified: Date };
      select: { id: true; email: true; name: true };
    }): Promise<{ id: string; email: string; name: string }>;
  };
}

export interface VerificationPrismaLike {
  $transaction<T>(fn: (tx: VerificationTxLike) => Promise<T>): Promise<T>;
}

export type ConsumeVerificationResult =
  | { status: "verified"; userId: string; email: string; name: string }
  | { status: "invalid" }
  | { status: "expired" }
  | { status: "already_used" };

/**
 * Replaces any outstanding verification tokens for a user atomically and
 * returns a fresh CSPRNG token (only its SHA-256 hash is persisted).
 */
export async function issueEmailVerificationToken(
  prisma: VerificationPrismaLike,
  userId: string,
  ttlMs: number = EMAIL_VERIFICATION_TOKEN_TTL_MS,
): Promise<GeneratedToken> {
  const generated = generateEmailVerificationToken(ttlMs);

  await prisma.$transaction(async (tx) => {
    await tx.emailVerificationToken.deleteMany({
      where: { userId },
    });
    await tx.emailVerificationToken.create({
      data: {
        userId,
        tokenHash: generated.tokenHash,
        expiresAt: generated.expiresAt,
      },
    });
  });

  return generated;
}

/**
 * Atomically validates and consumes a single-use email verification token.
 * Uses a conditional updateMany inside a database transaction so concurrent
 * requests with the same token can never both succeed.
 */
export async function consumeEmailVerificationToken(
  prisma: VerificationPrismaLike,
  rawToken: string | null | undefined,
  now: Date = new Date(),
): Promise<ConsumeVerificationResult> {
  const trimmed = rawToken?.trim() ?? "";
  if (trimmed.length < 20 || trimmed.length > 256 || !/^[A-Za-z0-9_-]+$/.test(trimmed)) {
    return { status: "invalid" };
  }

  const tokenHash = hashToken(trimmed);

  return prisma.$transaction(async (tx) => {
    const record = await tx.emailVerificationToken.findUnique({
      where: { tokenHash },
      select: { id: true, userId: true, expiresAt: true, usedAt: true },
    });

    if (!record) {
      return { status: "invalid" };
    }

    if (record.usedAt !== null) {
      return { status: "already_used" };
    }

    if (isTokenExpired(record.expiresAt, now)) {
      return { status: "expired" };
    }

    // Atomic single-use claim to eliminate race conditions.
    const claimed = await tx.emailVerificationToken.updateMany({
      where: {
        id: record.id,
        usedAt: null,
        expiresAt: { gt: now },
      },
      data: { usedAt: now },
    });

    if (claimed.count !== 1) {
      return { status: "already_used" };
    }

    const updatedUser = await tx.user.update({
      where: { id: record.userId },
      data: { emailVerified: now },
      select: { id: true, email: true, name: true },
    });

    // Clean up any other outstanding verification tokens for this user.
    await tx.emailVerificationToken.deleteMany({
      where: {
        userId: record.userId,
        id: { not: record.id },
      },
    });

    return {
      status: "verified",
      userId: updatedUser.id,
      email: updatedUser.email,
      name: updatedUser.name,
    };
  });
}
