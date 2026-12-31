import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  APP_SIDEBAR_ITEMS,
  INSTRUCTOR_SIDEBAR_ITEMS,
} from "../src/config/navigation.ts";
import { computeInstructorCourseAnalytics } from "../src/features/courses/instructor-analytics.ts";
import { isInstructorRole } from "../src/lib/auth/instructor-policy.ts";

describe("instructor portal navigation config", () => {
  it("preserves exact student sidebar items unchanged", () => {
    assert.deepEqual(
      APP_SIDEBAR_ITEMS.map((item) => ({ label: item.label, href: item.href })),
      [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Courses", href: "/courses" },
        { label: "Ask & Answer", href: "/questions" },
        { label: "Communities", href: "/communities" },
        { label: "AI Help", href: "/ai-help" },
      ],
    );
  });

  it("defines exact instructor sidebar items in requested order", () => {
    assert.deepEqual(
      INSTRUCTOR_SIDEBAR_ITEMS.map((item) => ({
        label: item.label,
        href: item.href,
      })),
      [
        { label: "Dashboard", href: "/instructor/dashboard" },
        { label: "My Courses", href: "/instructor/courses" },
        { label: "Create Course", href: "/instructor/courses/new" },
        { label: "Course Analytics", href: "/instructor/analytics" },
      ],
    );
  });

  it("uses database role check strictly for portal selection", () => {
    assert.equal(isInstructorRole("INSTRUCTOR"), true);
    assert.equal(isInstructorRole("STUDENT"), false);
    assert.equal(isInstructorRole(null), false);
    assert.equal(isInstructorRole(undefined), false);
  });
});

describe("computeInstructorCourseAnalytics", () => {
  it("returns zeroes and null completion rate when no courses exist", () => {
    const result = computeInstructorCourseAnalytics([]);
    assert.deepEqual(result.summary, {
      totalCourses: 0,
      publishedCourses: 0,
      totalEnrollments: 0,
      uniqueStudents: 0,
      completedEnrollments: 0,
      averageCompletionPercent: null,
    });
    assert.deepEqual(result.courses, []);
  });

  it("computes accurate unique learners, enrollments, completions, and ignores draft lesson completions", () => {
    const older = new Date("2026-10-01T00:00:00Z");
    const newer = new Date("2026-12-01T00:00:00Z");

    const result = computeInstructorCourseAnalytics([
      {
        id: "c-draft",
        slug: "draft-course",
        title: "Draft Course",
        category: "Programming",
        difficulty: "BEGINNER",
        isPublished: false,
        moduleCount: 1,
        publishedLessonIds: [],
        draftLessonCount: 2,
        updatedAt: newer,
        enrollments: [],
      },
      {
        id: "c-pub-1",
        slug: "dsa-mastery",
        title: "DSA Mastery",
        category: "Computer Science",
        difficulty: "INTERMEDIATE",
        isPublished: true,
        moduleCount: 2,
        publishedLessonIds: ["l1", "l2"],
        draftLessonCount: 1,
        updatedAt: older,
        enrollments: [
          {
            id: "e1",
            userId: "u1",
            completedAt: newer,
            completedLessonIds: ["l1", "l2", "draft-lesson-ignored"],
          },
          {
            id: "e2",
            userId: "u2",
            completedAt: null,
            completedLessonIds: ["l1"],
          },
        ],
      },
      {
        id: "c-pub-2",
        slug: "python-basics",
        title: "Python Basics",
        category: "Programming",
        difficulty: "BEGINNER",
        isPublished: true,
        moduleCount: 1,
        publishedLessonIds: ["p1", "p2"],
        draftLessonCount: 0,
        updatedAt: newer,
        enrollments: [
          {
            id: "e3",
            userId: "u1", // Same student as in DSA Mastery -> uniqueStudents = 2
            completedAt: null,
            completedLessonIds: [],
          },
        ],
      },
    ]);

    assert.deepEqual(result.summary, {
      totalCourses: 3,
      publishedCourses: 2,
      totalEnrollments: 3,
      uniqueStudents: 2,
      completedEnrollments: 1,
      // (100 + 50 + 0) / 3 = 50%
      averageCompletionPercent: 50,
    });

    // Ranked by enrollmentCount DESC, then updatedAt DESC
    assert.deepEqual(
      result.courses.map((c) => c.id),
      ["c-pub-1", "c-pub-2", "c-draft"],
    );
    assert.equal(result.courses[0].averageCompletionPercent, 75);
    assert.equal(result.courses[0].completedCount, 1);
    assert.equal(result.courses[1].averageCompletionPercent, 0);
    assert.equal(result.courses[2].averageCompletionPercent, null);
  });
});
