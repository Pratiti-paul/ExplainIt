import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  countCourseLessons,
  COURSE_CATEGORIES,
  filterSampleCourses,
  findSampleCourseBySlug,
  SAMPLE_COURSES,
} from "../src/features/courses/data/sample-courses.ts";

describe("courses sample catalog integrity", () => {
  it("defines the required category filter list and unique realistic sample courses", () => {
    assert.deepEqual(COURSE_CATEGORIES, [
      "All",
      "Programming",
      "Web Development",
      "Artificial Intelligence",
      "Data Science",
      "Mathematics",
      "Other",
    ]);

    assert.ok(SAMPLE_COURSES.length >= 6);
    const slugs = new Set(SAMPLE_COURSES.map((course) => course.slug));
    assert.equal(slugs.size, SAMPLE_COURSES.length);

    for (const course of SAMPLE_COURSES) {
      assert.equal(course.lessonCount, countCourseLessons(course));
      assert.ok(course.modules.length >= 2);
      assert.ok(course.learningOutcomes.length >= 3);
      assert.ok(course.instructor.name.length > 0);
    }

    const featured = SAMPLE_COURSES.filter((course) => course.featured);
    assert.equal(featured.length, 1);
  });

  it("looks up courses by slug safely and case-insensitively", () => {
    const course = findSampleCourseBySlug("python-fundamentals");
    assert.ok(course);
    assert.equal(course.title, "Python Fundamentals");

    const upper = findSampleCourseBySlug("DATA-STRUCTURES-AND-ALGORITHMS");
    assert.ok(upper);
    assert.equal(upper.id, "course-dsa");

    assert.equal(findSampleCourseBySlug("does-not-exist"), null);
    assert.equal(findSampleCourseBySlug("   "), null);
  });

  it("filters courses by category and search query across title, topic, tags, and instructor", () => {
    assert.equal(
      filterSampleCourses(SAMPLE_COURSES, { category: "All" }).length,
      SAMPLE_COURSES.length,
    );

    const programming = filterSampleCourses(SAMPLE_COURSES, {
      category: "Programming",
    });
    assert.ok(programming.length >= 2);
    assert.ok(programming.every((c) => c.category === "Programming"));

    const byTag = filterSampleCourses(SAMPLE_COURSES, { query: "postgresql" });
    assert.equal(byTag.length, 1);
    assert.equal(byTag[0].slug, "database-management-systems");

    const byInstructor = filterSampleCourses(SAMPLE_COURSES, {
      query: "hannah sato",
    });
    assert.equal(byInstructor.length, 1);
    assert.equal(byInstructor[0].slug, "mathematics-for-computer-science");

    const combined = filterSampleCourses(SAMPLE_COURSES, {
      category: "Artificial Intelligence",
      query: "neural",
    });
    assert.equal(combined.length, 1);
    assert.equal(combined[0].slug, "introduction-to-machine-learning");

    const noMatches = filterSampleCourses(SAMPLE_COURSES, {
      query: "quantum-basket-weaving",
    });
    assert.equal(noMatches.length, 0);
  });
});
