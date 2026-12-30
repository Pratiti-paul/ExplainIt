import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildCourseSeedPayload,
  mapDifficultyToDb,
  mapLessonTypeToDb,
  resolveInstructorEmail,
  seedInitialCourses,
  type CourseCreateSeed,
  type SeedCoursesPrismaClientLike,
} from "../prisma/seed-courses-lib.ts";
import { SAMPLE_COURSES } from "../src/features/courses/data/sample-courses.ts";

function createFakePrisma(users: Array<{ id: string; email: string; username: string }>) {
  const coursesBySlug = new Map<string, CourseCreateSeed & { id: string }>();
  let updateCalls = 0;
  let createCalls = 0;
  let nextId = 0;

  const prisma: SeedCoursesPrismaClientLike = {
    user: {
      findUnique: async ({ where }) => {
        const found = users.find((u) => u.email === where.email);
        return found ? { id: found.id, username: found.username } : null;
      },
    },
    $transaction: async (fn) =>
      fn({
        course: {
          findUnique: async ({ where }) => {
            const existing = coursesBySlug.get(where.slug);
            return existing ? { id: existing.id } : null;
          },
          create: async ({ data }) => {
            createCalls += 1;
            const id = `course-${++nextId}`;
            coursesBySlug.set(data.slug, { ...data, id });
            return { id };
          },
        },
      }),
  };

  return {
    prisma,
    coursesBySlug,
    getCreateCalls: () => createCalls,
    getUpdateCalls: () => updateCalls,
    markEdited: (slug: string, newTitle: string) => {
      const existing = coursesBySlug.get(slug);
      if (existing) {
        updateCalls += 1;
        coursesBySlug.set(slug, { ...existing, title: newTitle });
      }
    },
  };
}

describe("courses seed helpers and idempotency", () => {
  it("maps difficulties and lesson types to Prisma enums accurately", () => {
    assert.equal(mapDifficultyToDb("Beginner"), "BEGINNER");
    assert.equal(mapDifficultyToDb("Intermediate"), "INTERMEDIATE");
    assert.equal(mapDifficultyToDb("Advanced"), "ADVANCED");

    assert.equal(mapLessonTypeToDb("reading"), "READING");
    assert.equal(mapLessonTypeToDb("exercise"), "EXERCISE");
    assert.equal(mapLessonTypeToDb("project"), "PROJECT");
    assert.equal(mapLessonTypeToDb("quiz"), "QUIZ");
  });

  it("validates COURSE_INSTRUCTOR_EMAIL strictly with actionable errors", () => {
    assert.throws(
      () => resolveInstructorEmail({}),
      /Missing COURSE_INSTRUCTOR_EMAIL/,
    );
    assert.throws(
      () => resolveInstructorEmail({ COURSE_INSTRUCTOR_EMAIL: "   " }),
      /Missing COURSE_INSTRUCTOR_EMAIL/,
    );
    assert.throws(
      () => resolveInstructorEmail({ COURSE_INSTRUCTOR_EMAIL: "not-an-email" }),
      /Invalid COURSE_INSTRUCTOR_EMAIL/,
    );
    assert.equal(
      resolveInstructorEmail({ COURSE_INSTRUCTOR_EMAIL: "  Scholar@Example.com " }),
      "scholar@example.com",
    );
  });

  it("builds draft-only Course, CourseModule, and Lesson payloads preserving order", () => {
    const dsa = SAMPLE_COURSES[0];
    const payload = buildCourseSeedPayload(dsa, "user-123");

    assert.equal(payload.title, "Data Structures and Algorithms");
    assert.equal(payload.slug, "data-structures-and-algorithms");
    assert.equal(payload.difficulty, "INTERMEDIATE");
    assert.equal(payload.estimatedDuration, "18 hours");
    assert.equal(payload.instructorId, "user-123");
    assert.equal(payload.thumbnail, null);
    assert.equal(payload.isPublished, false);

    assert.equal(payload.modules.create.length, 3);
    assert.deepEqual(
      payload.modules.create.map((m) => m.position),
      [1, 2, 3],
    );

    const firstModuleLessons = payload.modules.create[0].lessons.create;
    assert.deepEqual(
      firstModuleLessons.map((l) => l.position),
      [1, 2, 3, 4],
    );
    assert.ok(firstModuleLessons.every((l) => l.isPublished === false));
    assert.ok(firstModuleLessons.every((l) => l.content === null));
    assert.ok(firstModuleLessons.every((l) => l.description === null));
  });

  it("fails cleanly when instructor user does not exist without creating records", async () => {
    const fake = createFakePrisma([]);

    await assert.rejects(
      () =>
        seedInitialCourses({
          prisma: fake.prisma,
          courses: SAMPLE_COURSES,
          env: { COURSE_INSTRUCTOR_EMAIL: "missing@example.com" },
        }),
      /No ExplainIt user account matches COURSE_INSTRUCTOR_EMAIL/,
    );
    assert.equal(fake.getCreateCalls(), 0);
  });

  it("seeds all 6 courses (18 modules, 57 lessons) once and skips existing courses without overwriting", async () => {
    const fake = createFakePrisma([
      { id: "u-1", email: "instructor@example.com", username: "scholar" },
    ]);

    const first = await seedInitialCourses({
      prisma: fake.prisma,
      courses: SAMPLE_COURSES,
      env: { COURSE_INSTRUCTOR_EMAIL: "INSTRUCTOR@example.com" },
    });

    assert.equal(first.instructorUsername, "scholar");
    assert.equal(first.coursesCreated, 6);
    assert.equal(first.coursesSkipped, 0);
    assert.equal(first.modulesCreated, 18);
    assert.equal(first.lessonsCreated, 57);
    assert.equal(fake.coursesBySlug.size, 6);

    // Simulate an instructor edit to an existing course
    fake.markEdited("python-fundamentals", "Python Fundamentals (Edited by Instructor)");

    const second = await seedInitialCourses({
      prisma: fake.prisma,
      courses: SAMPLE_COURSES,
      env: { COURSE_INSTRUCTOR_EMAIL: "instructor@example.com" },
    });

    assert.equal(second.coursesCreated, 0);
    assert.equal(second.coursesSkipped, 6);
    assert.equal(second.modulesCreated, 0);
    assert.equal(second.lessonsCreated, 0);
    assert.equal(fake.getCreateCalls(), 6);
    assert.equal(
      fake.coursesBySlug.get("python-fundamentals")?.title,
      "Python Fundamentals (Edited by Instructor)",
    );
  });
});
