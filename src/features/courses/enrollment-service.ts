import { prisma } from "@/lib/prisma";
import {
  deriveCoverCode,
  deriveCoverTone,
  mapDifficultyFromDb,
  mapLessonTypeFromDb,
} from "./course-query";
import {
  calculateCourseProgress,
  getAdjacentLessons,
  resolveResumeLessonId,
  type AdjacentLessonLink,
  type CourseProgressSummary,
} from "./enrollment-utils";
import type {
  CourseCoverTone,
  CourseDifficulty,
  CourseLessonType,
} from "./types";

export interface EnrollmentActionResult<T extends object = object> {
  ok: boolean;
  error?: string;
  data?: T;
}

export interface CourseEnrollmentStatus {
  isEnrolled: boolean;
  isInstructor: boolean;
  enrollmentId: string | null;
  enrolledAt: Date | null;
  completedAt: Date | null;
  progress: CourseProgressSummary;
  completedLessonIds: string[];
  resumeLessonId: string | null;
}

export interface MyLearningCourseItem {
  enrollmentId: string;
  courseId: string;
  slug: string;
  title: string;
  shortDescription: string;
  category: string;
  difficulty: CourseDifficulty;
  thumbnail: string | null;
  estimatedDuration: string;
  coverTone: CourseCoverTone;
  coverCode: string;
  instructor: {
    name: string;
    username: string;
  };
  enrolledAt: Date;
  completedAt: Date | null;
  lastAccessedAt: Date | null;
  progress: CourseProgressSummary;
  resumeLessonId: string | null;
}

export interface LessonReaderCurriculumModule {
  id: string;
  title: string;
  position: number;
  lessons: Array<{
    id: string;
    title: string;
    lessonType: CourseLessonType;
    durationMinutes: number;
    position: number;
    isCompleted: boolean;
  }>;
}

export type LessonReaderResult =
  | { status: "not_found" }
  | { status: "not_enrolled"; courseSlug: string; courseTitle: string }
  | {
      status: "ok";
      course: {
        id: string;
        slug: string;
        title: string;
        instructorName: string;
        instructorUsername: string;
      };
      lesson: {
        id: string;
        title: string;
        description: string | null;
        content: string | null;
        lessonType: CourseLessonType;
        durationMinutes: number;
        position: number;
        moduleTitle: string;
        isCompleted: boolean;
      };
      modules: LessonReaderCurriculumModule[];
      progress: CourseProgressSummary;
      previousLesson: AdjacentLessonLink | null;
      nextLesson: AdjacentLessonLink | null;
    };

export async function enrollInCourseForUser(
  actorUserId: string,
  courseId: string,
): Promise<
  EnrollmentActionResult<{
    enrollmentId: string;
    slug: string;
    resumeLessonId: string | null;
    alreadyEnrolled: boolean;
  }>
> {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: {
      id: true,
      slug: true,
      instructorId: true,
      isPublished: true,
      modules: {
        orderBy: { position: "asc" },
        select: {
          lessons: {
            where: { isPublished: true },
            orderBy: { position: "asc" },
            select: { id: true },
          },
        },
      },
    },
  });

  if (!course || !course.isPublished) {
    return { ok: false, error: "This course is not available for enrollment." };
  }

  if (course.instructorId === actorUserId) {
    return {
      ok: false,
      error: "Instructors cannot enroll in their own course.",
    };
  }

  const orderedPublishedIds = course.modules.flatMap((mod) =>
    mod.lessons.map((lesson) => lesson.id),
  );
  const firstLessonId = orderedPublishedIds[0] ?? null;

  const existing = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId: actorUserId, courseId: course.id } },
    select: { id: true, lastAccessedLessonId: true },
  });

  if (existing) {
    return {
      ok: true,
      data: {
        enrollmentId: existing.id,
        slug: course.slug,
        resumeLessonId: resolveResumeLessonId(
          orderedPublishedIds,
          existing.lastAccessedLessonId,
          new Set(),
        ),
        alreadyEnrolled: true,
      },
    };
  }

  try {
    const created = await prisma.enrollment.create({
      data: {
        userId: actorUserId,
        courseId: course.id,
        lastAccessedLessonId: firstLessonId,
      },
      select: { id: true },
    });

    return {
      ok: true,
      data: {
        enrollmentId: created.id,
        slug: course.slug,
        resumeLessonId: firstLessonId,
        alreadyEnrolled: false,
      },
    };
  } catch (error) {
    // Handle concurrent duplicate enrollment cleanly via unique constraint.
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "P2002"
    ) {
      const concurrent = await prisma.enrollment.findUnique({
        where: { userId_courseId: { userId: actorUserId, courseId: course.id } },
        select: { id: true },
      });
      if (concurrent) {
        return {
          ok: true,
          data: {
            enrollmentId: concurrent.id,
            slug: course.slug,
            resumeLessonId: firstLessonId,
            alreadyEnrolled: true,
          },
        };
      }
    }
    throw error;
  }
}

export async function getEnrollmentStatusForCourse(
  actorUserId: string,
  courseId: string,
  instructorId: string,
  orderedPublishedLessonIds: readonly string[],
): Promise<CourseEnrollmentStatus> {
  const isInstructor = instructorId === actorUserId;
  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId: actorUserId, courseId } },
    select: {
      id: true,
      enrolledAt: true,
      completedAt: true,
      lastAccessedLessonId: true,
      lessonCompletions: {
        select: { lessonId: true },
      },
    },
  });

  if (!enrollment) {
    return {
      isEnrolled: false,
      isInstructor,
      enrollmentId: null,
      enrolledAt: null,
      completedAt: null,
      progress: calculateCourseProgress(orderedPublishedLessonIds, new Set()),
      completedLessonIds: [],
      resumeLessonId: orderedPublishedLessonIds[0] ?? null,
    };
  }

  const completedSet = new Set(
    enrollment.lessonCompletions.map((item) => item.lessonId),
  );
  const progress = calculateCourseProgress(orderedPublishedLessonIds, completedSet);
  const resumeLessonId = resolveResumeLessonId(
    orderedPublishedLessonIds,
    enrollment.lastAccessedLessonId,
    completedSet,
  );

  return {
    isEnrolled: true,
    isInstructor,
    enrollmentId: enrollment.id,
    enrolledAt: enrollment.enrolledAt,
    completedAt: enrollment.completedAt,
    progress,
    completedLessonIds: [...completedSet],
    resumeLessonId,
  };
}

export async function listUserEnrollments(
  actorUserId: string,
): Promise<{ items: MyLearningCourseItem[]; hasLoadError: boolean }> {
  try {
    const rows = await prisma.enrollment.findMany({
      where: {
        userId: actorUserId,
        course: { isPublished: true },
      },
      orderBy: [
        { lastAccessedAt: { sort: "desc", nulls: "last" } },
        { enrolledAt: "desc" },
      ],
      select: {
        id: true,
        enrolledAt: true,
        completedAt: true,
        lastAccessedLessonId: true,
        lastAccessedAt: true,
        lessonCompletions: {
          select: { lessonId: true },
        },
        course: {
          select: {
            id: true,
            slug: true,
            title: true,
            shortDescription: true,
            category: true,
            difficulty: true,
            thumbnail: true,
            estimatedDuration: true,
            instructor: {
              select: { name: true, username: true },
            },
            modules: {
              orderBy: { position: "asc" },
              select: {
                lessons: {
                  where: { isPublished: true },
                  orderBy: { position: "asc" },
                  select: { id: true },
                },
              },
            },
          },
        },
      },
    });

    const items: MyLearningCourseItem[] = rows.map((row) => {
      const orderedPublishedIds = row.course.modules.flatMap((m) =>
        m.lessons.map((l) => l.id),
      );
      const completedSet = new Set(
        row.lessonCompletions.map((c) => c.lessonId),
      );
      const progress = calculateCourseProgress(orderedPublishedIds, completedSet);
      const resumeLessonId = resolveResumeLessonId(
        orderedPublishedIds,
        row.lastAccessedLessonId,
        completedSet,
      );

      return {
        enrollmentId: row.id,
        courseId: row.course.id,
        slug: row.course.slug,
        title: row.course.title,
        shortDescription: row.course.shortDescription,
        category: row.course.category,
        difficulty: mapDifficultyFromDb(row.course.difficulty),
        thumbnail: row.course.thumbnail,
        estimatedDuration: row.course.estimatedDuration,
        coverTone: deriveCoverTone(row.course.category),
        coverCode: deriveCoverCode(row.course.category, row.course.slug),
        instructor: {
          name: row.course.instructor.name,
          username: row.course.instructor.username,
        },
        enrolledAt: row.enrolledAt,
        completedAt: row.completedAt,
        lastAccessedAt: row.lastAccessedAt,
        progress,
        resumeLessonId,
      };
    });

    return { items, hasLoadError: false };
  } catch (error) {
    console.error("[my-learning-load]", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return { items: [], hasLoadError: true };
  }
}

export async function getLessonReaderData(
  actorUserId: string,
  courseSlug: string,
  lessonId: string,
): Promise<LessonReaderResult> {
  const slug = courseSlug.trim();
  const targetLessonId = lessonId.trim();
  if (!slug || !targetLessonId) return { status: "not_found" };

  const course = await prisma.course.findFirst({
    where: { slug, isPublished: true },
    select: {
      id: true,
      slug: true,
      title: true,
      instructor: { select: { name: true, username: true } },
      modules: {
        orderBy: { position: "asc" },
        select: {
          id: true,
          title: true,
          position: true,
          lessons: {
            where: { isPublished: true },
            orderBy: { position: "asc" },
            select: {
              id: true,
              title: true,
              description: true,
              content: true,
              lessonType: true,
              durationMinutes: true,
              position: true,
            },
          },
        },
      },
    },
  });

  if (!course) return { status: "not_found" };

  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId: actorUserId, courseId: course.id } },
    select: {
      id: true,
      lessonCompletions: { select: { lessonId: true } },
    },
  });

  if (!enrollment) {
    return {
      status: "not_enrolled",
      courseSlug: course.slug,
      courseTitle: course.title,
    };
  }

  // Locate lesson strictly inside THIS course's published lessons.
  let activeModuleTitle = "";
  let activeLesson: (typeof course.modules)[number]["lessons"][number] | null =
    null;

  for (const mod of course.modules) {
    const found = mod.lessons.find((l) => l.id === targetLessonId);
    if (found) {
      activeModuleTitle = mod.title;
      activeLesson = found;
      break;
    }
  }

  if (!activeLesson) {
    return { status: "not_found" };
  }

  const completedSet = new Set(
    enrollment.lessonCompletions.map((c) => c.lessonId),
  );
  const flatLessons = course.modules.flatMap((m) =>
    m.lessons.map((l) => ({ id: l.id, title: l.title })),
  );
  const orderedPublishedIds = flatLessons.map((l) => l.id);
  const progress = calculateCourseProgress(orderedPublishedIds, completedSet);
  const { previous, next } = getAdjacentLessons(flatLessons, activeLesson.id);

  // Record last accessed lesson (non-blocking best effort).
  await prisma.enrollment.update({
    where: { id: enrollment.id },
    data: {
      lastAccessedLessonId: activeLesson.id,
      lastAccessedAt: new Date(),
    },
  });

  const modules: LessonReaderCurriculumModule[] = course.modules.map((mod) => ({
    id: mod.id,
    title: mod.title,
    position: mod.position,
    lessons: mod.lessons.map((l) => ({
      id: l.id,
      title: l.title,
      lessonType: mapLessonTypeFromDb(l.lessonType),
      durationMinutes: l.durationMinutes,
      position: l.position,
      isCompleted: completedSet.has(l.id),
    })),
  }));

  return {
    status: "ok",
    course: {
      id: course.id,
      slug: course.slug,
      title: course.title,
      instructorName: course.instructor.name,
      instructorUsername: course.instructor.username,
    },
    lesson: {
      id: activeLesson.id,
      title: activeLesson.title,
      description: activeLesson.description,
      content: activeLesson.content,
      lessonType: mapLessonTypeFromDb(activeLesson.lessonType),
      durationMinutes: activeLesson.durationMinutes,
      position: activeLesson.position,
      moduleTitle: activeModuleTitle,
      isCompleted: completedSet.has(activeLesson.id),
    },
    modules,
    progress,
    previousLesson: previous,
    nextLesson: next,
  };
}

export async function setLessonCompletionForUser(
  actorUserId: string,
  lessonId: string,
  completed: boolean,
): Promise<
  EnrollmentActionResult<{
    courseSlug: string;
    lessonId: string;
    completed: boolean;
    progress: CourseProgressSummary;
  }>
> {
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    select: {
      id: true,
      isPublished: true,
      module: {
        select: {
          course: {
            select: {
              id: true,
              slug: true,
              isPublished: true,
              modules: {
                select: {
                  lessons: {
                    where: { isPublished: true },
                    select: { id: true },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (
    !lesson ||
    !lesson.isPublished ||
    !lesson.module.course.isPublished
  ) {
    return { ok: false, error: "Lesson not available." };
  }

  const course = lesson.module.course;
  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId: actorUserId, courseId: course.id } },
    select: { id: true },
  });

  if (!enrollment) {
    return {
      ok: false,
      error: "Please enroll in this course to track progress.",
    };
  }

  const publishedIds = course.modules.flatMap((m) => m.lessons.map((l) => l.id));

  const progress = await prisma.$transaction(async (tx) => {
    if (completed) {
      await tx.lessonCompletion.upsert({
        where: {
          enrollmentId_lessonId: {
            enrollmentId: enrollment.id,
            lessonId: lesson.id,
          },
        },
        update: {},
        create: {
          enrollmentId: enrollment.id,
          lessonId: lesson.id,
        },
      });
    } else {
      await tx.lessonCompletion.deleteMany({
        where: {
          enrollmentId: enrollment.id,
          lessonId: lesson.id,
        },
      });
    }

    const completions = await tx.lessonCompletion.findMany({
      where: { enrollmentId: enrollment.id },
      select: { lessonId: true },
    });
    const nextProgress = calculateCourseProgress(
      publishedIds,
      new Set(completions.map((c) => c.lessonId)),
    );

    await tx.enrollment.update({
      where: { id: enrollment.id },
      data: {
        lastAccessedLessonId: lesson.id,
        lastAccessedAt: new Date(),
        completedAt: nextProgress.isComplete ? new Date() : null,
      },
    });

    return nextProgress;
  });

  return {
    ok: true,
    data: {
      courseSlug: course.slug,
      lessonId: lesson.id,
      completed,
      progress,
    },
  };
}
