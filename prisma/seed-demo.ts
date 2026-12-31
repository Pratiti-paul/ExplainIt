import { PrismaClient } from "@prisma/client";
import {
  seedDemoEnvironment,
  type SeedDemoPrismaLike,
} from "./seed-demo-lib.ts";

async function main(): Promise<void> {
  const prisma = new PrismaClient();

  try {
    const result = await seedDemoEnvironment({
      prisma: prisma as unknown as SeedDemoPrismaLike,
      env: process.env,
    });

    console.log("Demo environment setup complete.");
    console.log(
      `Demo Student: ${result.studentCreated ? "created" : "updated"}, Demo Instructor: ${result.instructorCreated ? "created" : "updated"}`,
    );
    console.log(
      `Demo courses created: ${result.coursesCreated}, skipped (existing): ${result.coursesSkipped}`,
    );
    console.log(
      `Enrollments ensured: ${result.enrollmentsEnsured}, lesson completions ensured: ${result.completionsEnsured}`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  const message =
    error instanceof Error
      ? error.message
      : "Unexpected error while provisioning demo environment.";
  console.error(`[seed-demo] ${message}`);
  process.exitCode = 1;
});
