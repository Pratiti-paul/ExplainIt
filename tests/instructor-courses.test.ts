import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createCourseSchema,
  createLessonSchema,
  createModuleSchema,
  isValidThumbnailUrl,
  reorderLessonsSchema,
  reorderModulesSchema,
  resolveUniqueCourseSlug,
  slugifyCourseTitle,
  validateCourseForPublish,
} from "../src/features/courses/instructor-validation.ts";

describe("instructor course validation and slug generation", () => {
  it("generates URL-safe slugs and handles collisions deterministically", () => {
    assert.equal(
      slugifyCourseTitle("Data Structures & Algorithms!"),
      "data-structures-algorithms",
    );
    assert.equal(slugifyCourseTitle("   "), "course");

    const existing = new Set([
      "python-fundamentals",
      "python-fundamentals-2",
    ]);
    assert.equal(
      resolveUniqueCourseSlug("Python Fundamentals", existing),
      "python-fundamentals-3",
    );
    assert.equal(
      resolveUniqueCourseSlug("Brand New Course", existing),
      "brand-new-course",
    );
  });

  it("validates thumbnail URLs and blocks unsafe schemes", () => {
    assert.equal(isValidThumbnailUrl(""), true);
    assert.equal(isValidThumbnailUrl("https://example.com/cover.jpg"), true);
    assert.equal(isValidThumbnailUrl("/images/course.png"), true);
    assert.equal(isValidThumbnailUrl("//evil.com/x.png"), false);
    assert.equal(isValidThumbnailUrl("javascript:alert(1)"), false);
    assert.equal(isValidThumbnailUrl("data:image/svg+xml,<svg/>"), false);
  });

  it("validates course creation and strips forged instructorId/isPublished fields", () => {
    const valid = createCourseSchema.safeParse({
      title: "Graph Theory Essentials",
      shortDescription: "Understand trees, paths, flows, and matching clearly.",
      description:
        "A calm, structured introduction to graph theory for computer science learners with worked examples.",
      category: "Mathematics",
      difficulty: "INTERMEDIATE",
      estimatedDuration: "10 hours",
      thumbnail: "",
      instructorId: "forged-user",
      isPublished: true,
    });
    assert.equal(valid.success, true);
    if (valid.success) {
      assert.equal("instructorId" in valid.data, false);
      assert.equal("isPublished" in valid.data, false);
    }

    assert.equal(
      createCourseSchema.safeParse({
        title: "Hi",
        shortDescription: "Too short",
        description: "Too short",
        category: "Invalid",
        difficulty: "EXPERT",
        estimatedDuration: "",
      }).success,
      false,
    );
  });

  it("validates module, lesson, and reorder schemas strictly", () => {
    assert.equal(
      createModuleSchema.safeParse({
        courseId: "c-1",
        title: "Module 1",
        description: "Intro",
      }).success,
      true,
    );
    assert.equal(
      createLessonSchema.safeParse({
        moduleId: "m-1",
        title: "First Lesson",
        lessonType: "QUIZ",
        durationMinutes: "15",
      }).success,
      true,
    );
    assert.equal(
      createLessonSchema.safeParse({
        moduleId: "m-1",
        title: "Bad Duration",
        lessonType: "READING",
        durationMinutes: 0,
      }).success,
      false,
    );
    assert.equal(
      reorderModulesSchema.safeParse({
        courseId: "c-1",
        orderedModuleIds: ["m-2", "m-1"],
      }).success,
      true,
    );
    assert.equal(
      reorderLessonsSchema.safeParse({
        moduleId: "m-1",
        orderedLessonIds: [],
      }).success,
      false,
    );
  });

  it("enforces publishing readiness checklist and tracks draft vs published lessons", () => {
    const emptyCourse = validateCourseForPublish({
      title: "Draft Course",
      shortDescription: "Valid short description text.",
      description: "A valid detailed course overview description for learners.",
      modules: [],
    });
    assert.equal(emptyCourse.ready, false);
    assert.ok(emptyCourse.errors.some((e) => e.includes("module")));
    assert.ok(emptyCourse.errors.some((e) => e.includes("lesson")));

    const noLessons = validateCourseForPublish({
      title: "Course With Empty Module",
      shortDescription: "Valid short description text.",
      description: "A valid detailed course overview description for learners.",
      modules: [{ title: "Module 1", lessons: [] }],
    });
    assert.equal(noLessons.ready, false);

    const readyWithDrafts = validateCourseForPublish({
      title: "Ready Course",
      shortDescription: "Valid short description text.",
      description: "A valid detailed course overview description for learners.",
      modules: [
        {
          title: "Module 1",
          lessons: [
            { title: "Published Lesson", durationMinutes: 20, isPublished: true },
            { title: "Draft Lesson", durationMinutes: 15, isPublished: false },
          ],
        },
      ],
    });
    assert.equal(readyWithDrafts.ready, true);
    assert.equal(readyWithDrafts.totalModules, 1);
    assert.equal(readyWithDrafts.totalLessons, 2);
    assert.equal(readyWithDrafts.publishedLessons, 1);
    assert.equal(readyWithDrafts.draftLessons, 1);
  });
});
