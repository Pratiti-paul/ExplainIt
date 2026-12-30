import { PrismaClient } from "@prisma/client";
import {
  DSA_COURSE_CONTENT,
  DSA_COURSE_SLUG,
  DSA_MODULE_DESCRIPTIONS,
  ORIGINAL_SEED_METADATA,
} from "./content/dsa/course-meta.ts";
import { MODULE_1_LESSONS } from "./content/dsa/module-1.ts";
import { MODULE_2_LESSONS } from "./content/dsa/module-2.ts";
import { MODULE_3_LESSONS } from "./content/dsa/module-3.ts";

const ALL_LESSONS = [
  ...MODULE_1_LESSONS,
  ...MODULE_2_LESSONS,
  ...MODULE_3_LESSONS,
];

function isBlank(value: string | null | undefined): boolean {
  return !value || value.trim().length === 0;
}

function shouldFillCourseField(
  current: string | null | undefined,
  seedDefault: string,
): boolean {
  return isBlank(current) || current?.trim() === seedDefault.trim();
}

async function main(): Promise<void> {
  const prisma = new PrismaClient();

  try {
    const course = await prisma.course.findUnique({
      where: { slug: DSA_COURSE_SLUG },
      include: {
        modules: {
          orderBy: { position: "asc" },
          include: {
            lessons: {
              orderBy: { position: "asc" },
            },
          },
        },
      },
    });

    if (!course) {
      throw new Error(
        `Course "${DSA_COURSE_SLUG}" was not found. Run npm run db:seed:courses first. No records were created.`,
      );
    }

    let courseUpdated = false;
    let modulesUpdated = 0;
    let modulesSkipped = 0;
    let lessonsUpdated = 0;
    let lessonsSkipped = 0;

    // 1. Update course metadata only if empty or still equal to original seed text.
    const courseUpdates: {
      shortDescription?: string;
      description?: string;
    } = {};

    if (
      shouldFillCourseField(
        course.shortDescription,
        ORIGINAL_SEED_METADATA.shortDescription,
      ) &&
      course.shortDescription.trim() !== DSA_COURSE_CONTENT.shortDescription.trim()
    ) {
      courseUpdates.shortDescription = DSA_COURSE_CONTENT.shortDescription;
    }

    if (
      shouldFillCourseField(
        course.description,
        ORIGINAL_SEED_METADATA.description,
      ) &&
      course.description.trim() !== DSA_COURSE_CONTENT.description.trim()
    ) {
      courseUpdates.description = DSA_COURSE_CONTENT.description;
    }

    if (Object.keys(courseUpdates).length > 0) {
      await prisma.course.update({
        where: { id: course.id },
        data: courseUpdates,
      });
      courseUpdated = true;
    }

    // 2. Update module descriptions safely (preserve IDs, titles, order, and custom edits).
    for (const mod of course.modules) {
      const targetDesc = DSA_MODULE_DESCRIPTIONS[mod.position];
      const seedDefaultDesc = ORIGINAL_SEED_METADATA.moduleDescriptions[mod.position] ?? "";

      if (
        targetDesc &&
        shouldFillCourseField(mod.description, seedDefaultDesc) &&
        (mod.description ?? "").trim() !== targetDesc.trim()
      ) {
        await prisma.courseModule.update({
          where: { id: mod.id },
          data: { description: targetDesc },
        });
        modulesUpdated += 1;
      } else {
        modulesSkipped += 1;
      }

      // 3. Populate empty lesson description/content fields only (never overwrite existing content).
      for (const lesson of mod.lessons) {
        const seed = ALL_LESSONS.find(
          (item) =>
            item.modulePosition === mod.position &&
            item.lessonPosition === lesson.position,
        );

        if (!seed) {
          lessonsSkipped += 1;
          continue;
        }

        const lessonUpdates: {
          description?: string;
          content?: string;
        } = {};

        if (isBlank(lesson.description)) {
          lessonUpdates.description = seed.description;
        }
        if (isBlank(lesson.content)) {
          lessonUpdates.content = seed.content;
        }

        if (Object.keys(lessonUpdates).length > 0) {
          await prisma.lesson.update({
            where: { id: lesson.id },
            data: lessonUpdates,
          });
          lessonsUpdated += 1;
        } else {
          lessonsSkipped += 1;
        }
      }
    }

    console.log("DSA course content population summary:");
    console.log(`Target slug: ${course.slug} (id: ${course.id})`);
    console.log(`Course isPublished: ${course.isPublished} (unchanged)`);
    console.log(`Course metadata: ${courseUpdated ? "updated" : "skipped (already populated / edited)"}`);
    console.log(`Modules: ${modulesUpdated} updated, ${modulesSkipped} skipped`);
    console.log(`Lessons: ${lessonsUpdated} updated, ${lessonsSkipped} skipped`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  const message =
    error instanceof Error ? error.message : "Unexpected error populating DSA course.";
  console.error(`[populate-dsa] ${message}`);
  process.exitCode = 1;
});
