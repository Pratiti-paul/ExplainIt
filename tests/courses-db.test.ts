import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildCourseOrderBy,
  buildCoursesUrl,
  buildPublishedCourseWhere,
  COURSE_PAGE_SIZE,
  mapCourseDetailRecord,
  mapCourseSummaryRecord,
  parseCourseQueryParams,
} from "../src/features/courses/course-query.ts";

describe("courses database query parsing and URL building", () => {
  it("parses valid params safely and ignores untrusted draft flags", () => {
    const parsed = parseCourseQueryParams({
      q: "  python  ",
      category: "programming",
      difficulty: "beginner",
      sort: "title",
      page: "2",
      isPublished: "false",
      includeDrafts: "true",
    });

    assert.deepEqual(parsed, {
      q: "python",
      category: "Programming",
      difficulty: "Beginner",
      sort: "title",
      page: 2,
    });
    assert.equal("includeDrafts" in parsed, false);
    assert.equal("isPublished" in parsed, false);
  });

  it("falls back cleanly for invalid categories, difficulties, sorts, and pages", () => {
    assert.deepEqual(
      parseCourseQueryParams({
        category: "Invalid",
        difficulty: "Expert",
        sort: "views",
        page: "-3",
      }),
      {
        q: "",
        category: "All",
        difficulty: "All",
        sort: "newest",
        page: 1,
      },
    );
  });

  it("builds canonical /courses URLs omitting default values", () => {
    assert.equal(buildCoursesUrl({}), "/courses");
    assert.equal(
      buildCoursesUrl({
        q: "sql",
        category: "Data Science",
        difficulty: "Intermediate",
        sort: "title",
        page: 3,
      }),
      "/courses?q=sql&category=Data+Science&difficulty=Intermediate&sort=title&page=3",
    );
    assert.equal(
      buildCoursesUrl({ category: "All", difficulty: "All", sort: "newest", page: 1 }),
      "/courses",
    );
  });
});

describe("published-only Prisma filters and record mappers", () => {
  it("always enforces isPublished = true unconditionally in where clauses", () => {
    const baseWhere = buildPublishedCourseWhere(parseCourseQueryParams({}));
    assert.deepEqual(baseWhere, { isPublished: true });

    const filteredWhere = buildPublishedCourseWhere(
      parseCourseQueryParams({
        q: "graphs",
        category: "Programming",
        difficulty: "Intermediate",
      }),
    ) as { AND: Array<Record<string, unknown>> };

    assert.deepEqual(filteredWhere.AND[0], { isPublished: true });
    assert.deepEqual(filteredWhere.AND[1], { category: "Programming" });
    assert.deepEqual(filteredWhere.AND[2], { difficulty: "INTERMEDIATE" });
    assert.ok(Array.isArray(filteredWhere.AND[3].OR));
  });

  it("builds deterministic orderBy rules and uses expected page size", () => {
    assert.equal(COURSE_PAGE_SIZE, 9);
    assert.deepEqual(buildCourseOrderBy("newest"), [
      { createdAt: "desc" },
      { title: "asc" },
    ]);
    assert.deepEqual(buildCourseOrderBy("title"), [
      { title: "asc" },
      { createdAt: "desc" },
    ]);
  });

  it("maps CourseSummary safely with published lesson counts and no private instructor fields", () => {
    const summary = mapCourseSummaryRecord({
      id: "c-1",
      slug: "python-fundamentals",
      title: "Python Fundamentals",
      shortDescription: "Learn Python cleanly.",
      category: "Programming",
      difficulty: "BEGINNER",
      thumbnail: null,
      estimatedDuration: "12 hours",
      createdAt: new Date("2026-12-30T10:00:00Z"),
      instructor: {
        name: "Arjun Nair",
        username: "arjun",
        image: null,
      },
      modules: [
        { _count: { lessons: 3 } },
        { _count: { lessons: 2 } },
      ],
    });

    assert.equal(summary.difficulty, "Beginner");
    assert.equal(summary.moduleCount, 2);
    assert.equal(summary.lessonCount, 5);
    assert.equal(summary.coverCode, "PY");
    assert.equal("email" in summary.instructor, false);
  });

  it("maps CourseDetail and guarantees modules and lessons are ordered ascending by position", () => {
    const detail = mapCourseDetailRecord({
      id: "c-2",
      slug: "algorithms",
      title: "Algorithms",
      shortDescription: "Core algorithms.",
      description: "Detailed overview.",
      category: "Programming",
      difficulty: "INTERMEDIATE",
      thumbnail: "https://example.com/cover.png",
      estimatedDuration: "18 hours",
      instructorId: "inst-1",
      createdAt: new Date("2026-12-30T10:00:00Z"),
      instructor: {
        name: "Dr. Meera",
        username: "meera",
        image: null,
      },
      modules: [
        {
          id: "m-2",
          title: "Module 2",
          description: "Second module",
          position: 2,
          lessons: [
            {
              id: "l-2b",
              title: "Second Lesson",
              description: null,
              lessonType: "QUIZ",
              durationMinutes: 20,
              position: 2,
            },
            {
              id: "l-2a",
              title: "First Lesson",
              description: null,
              lessonType: "READING",
              durationMinutes: 30,
              position: 1,
            },
          ],
        },
        {
          id: "m-1",
          title: "Module 1",
          description: null,
          position: 1,
          lessons: [
            {
              id: "l-1a",
              title: "Intro",
              description: null,
              lessonType: "EXERCISE",
              durationMinutes: 25,
              position: 1,
            },
          ],
        },
      ],
    });

    assert.deepEqual(
      detail.modules.map((m) => m.id),
      ["m-1", "m-2"],
    );
    assert.deepEqual(
      detail.modules[1].lessons.map((l) => l.id),
      ["l-2a", "l-2b"],
    );
    assert.equal(detail.modules[1].lessons[1].type, "quiz");
    assert.equal(detail.modules[0].lessons[0].type, "exercise");
    assert.equal(detail.moduleCount, 2);
    assert.equal(detail.lessonCount, 3);
  });
});
