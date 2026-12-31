import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient(): PrismaClient {
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

function getPrismaClient(): PrismaClient {
  const existing = globalForPrisma.prisma;

  // In development, reuse the cached singleton unless a schema migration
  // added new model delegates (e.g. `question`, `answer`) after startup.
  if (
    existing &&
    "question" in existing &&
    "answer" in existing &&
    "questionVote" in existing &&
    "answerVote" in existing &&
    "community" in existing &&
    "communityMember" in existing &&
    "course" in existing &&
    "courseModule" in existing &&
    "lesson" in existing &&
    "enrollment" in existing &&
    "lessonCompletion" in existing &&
    "emailVerificationToken" in existing
  ) {
    return existing;
  }

  if (globalForPrisma.prisma) {
    // Gracefully close a replaced pre-migration dev client to avoid leaking idle sockets.
    void globalForPrisma.prisma.$disconnect().catch(() => {});
  }

  const client = createPrismaClient();
  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.prisma = client;
  }
  return client;
}

export const prisma = getPrismaClient();
