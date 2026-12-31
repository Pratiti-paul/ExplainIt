import { PrismaClient } from "@prisma/client";
import {
  promoteConfiguredInstructor,
  type PromoteInstructorPrismaLike,
} from "./promote-instructor-lib.ts";

async function main(): Promise<void> {
  const prisma = new PrismaClient();

  try {
    const result = await promoteConfiguredInstructor({
      prisma: prisma as unknown as PromoteInstructorPrismaLike,
      env: process.env,
    });

    if (result.status === "already_instructor") {
      console.log(
        "Instructor promotion check complete: target account is already INSTRUCTOR. No change was necessary.",
      );
      return;
    }

    console.log(
      "Instructor promotion complete: exactly one existing account was promoted to INSTRUCTOR.",
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  const message =
    error instanceof Error
      ? error.message
      : "Unexpected error while promoting instructor account.";
  console.error(`[promote-instructor] ${message}`);
  process.exitCode = 1;
});
