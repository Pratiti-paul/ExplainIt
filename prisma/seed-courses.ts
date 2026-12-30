import { PrismaClient } from "@prisma/client";
import { SAMPLE_COURSES } from "../src/features/courses/data/sample-courses.ts";
import {
  seedInitialCourses,
  type SeedCoursesPrismaClientLike,
} from "./seed-courses-lib.ts";

async function main(): Promise<void> {
  const prisma = new PrismaClient();

  try {
    const result = await seedInitialCourses({
      prisma: prisma as unknown as SeedCoursesPrismaClientLike,
      courses: SAMPLE_COURSES,
      env: process.env,
    });

    console.log("Courses seed completed.");
    console.log(`Instructor: @${result.instructorUsername}`);
    console.log(
      `Courses created: ${result.coursesCreated}, skipped (already existed): ${result.coursesSkipped}`,
    );
    console.log(
      `Modules created: ${result.modulesCreated}, lessons created: ${result.lessonsCreated}`,
    );
    if (result.createdSlugs.length > 0) {
      console.log(`Created slugs: ${result.createdSlugs.join(", ")}`);
    }
    if (result.skippedSlugs.length > 0) {
      console.log(`Skipped slugs: ${result.skippedSlugs.join(", ")}`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  const message =
    error instanceof Error ? error.message : "Unexpected error while seeding courses.";
  console.error(`[seed-courses] ${message}`);
  process.exitCode = 1;
});
