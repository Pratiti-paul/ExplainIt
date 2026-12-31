import {
  INSTRUCTOR_UNAUTHORIZED_ERROR,
  isInstructorRole,
} from "@/lib/auth/instructor-policy";
import { prisma } from "@/lib/prisma";
import {
  computeInstructorCourseAnalytics,
  type InstructorAnalyticsSummary,
  type InstructorCourseAnalyticsRow,
  type RawAnalyticsCourseInput,
} from "./instructor-analytics.ts";
import {
  resolveUniqueCourseSlug,
  slugifyCourseTitle,
  validateCourseForPublish,
  type CreateCourseInput,
  type CreateLessonInput,
  type CreateModuleInput,
  type InstructorActionResult,
  type PublishValidationResult,
  type UpdateCourseInput,
  type UpdateLessonInput,
  type UpdateModuleInput,
} from "./instructor-validation.ts";
import type { CourseDifficultyDb, LessonTypeDb } from "./types.ts";

export interface InstructorCourseListItem {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  category: string;
  difficulty: CourseDifficultyDb;
  estimatedDuration: string;
  isPublished: boolean;
  moduleCount: number;
  lessonCount: number;
  publishedLessonCount: number;
  updatedAt: Date;
}

export interface InstructorLessonItem {
  id: string;
  moduleId: string;
  title: string;
  description: string | null;
  content: string | null;
  lessonType: LessonTypeDb;
  durationMinutes: number;
  position: number;
  isPublished: boolean;
}

export interface InstructorModuleItem {
  id: string;
  courseId: string;
  title: string;
  description: string | null;
  position: number;
  lessons: InstructorLessonItem[];
}

export interface InstructorCourseDetail {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  description: string;
  category: string;
  difficulty: CourseDifficultyDb;
  thumbnail: string | null;
  estimatedDuration: string;
  isPublished: boolean;
  instructorId: string;
  updatedAt: Date;
  modules: InstructorModuleItem[];
  publishStatus: PublishValidationResult;
}

export function isAuthorizedCourseOwner(
  courseInstructorId: string,
  actorUserId: string,
): boolean {
  return Boolean(actorUserId) && courseInstructorId === actorUserId;
}

/**
 * Validates that a reorder request contains every existing sibling ID exactly once.
 */
export function isValidCompletePermutation(
  existingIds: readonly string[],
  requestedIds: readonly string[],
): boolean {
  if (existingIds.length !== requestedIds.length) return false;
  const existingSet = new Set(existingIds);
  const seen = new Set<string>();
  for (const id of requestedIds) {
    if (!existingSet.has(id) || seen.has(id)) return false;
    seen.add(id);
  }
  return seen.size === existingSet.size;
}

/**
 * Verifies the actor's current database role is INSTRUCTOR.
 * Fails closed if the user does not exist or has any non-INSTRUCTOR role.
 */
async function verifyAuthorizedInstructorActor(
  actorUserId: string,
): Promise<{ ok: true; userId: string } | { ok: false; error: string }> {
  const id = actorUserId.trim();
  if (!id) {
    return { ok: false, error: INSTRUCTOR_UNAUTHORIZED_ERROR };
  }

  const actor = await prisma.user.findUnique({
    where: { id },
    select: { id: true, role: true },
  });

  if (!actor || !isInstructorRole(actor.role)) {
    return { ok: false, error: INSTRUCTOR_UNAUTHORIZED_ERROR };
  }

  return { ok: true, userId: actor.id };
}

export async function listInstructorCourses(actorUserId: string): Promise<{
  drafts: InstructorCourseListItem[];
  published: InstructorCourseListItem[];
}> {
  const auth = await verifyAuthorizedInstructorActor(actorUserId);
  if (!auth.ok) {
    return { drafts: [], published: [] };
  }

  const rows = await prisma.course.findMany({
    where: { instructorId: auth.userId },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      slug: true,
      title: true,
      shortDescription: true,
      category: true,
      difficulty: true,
      estimatedDuration: true,
      isPublished: true,
      updatedAt: true,
      modules: {
        select: {
          lessons: {
            select: { isPublished: true },
          },
        },
      },
    },
  });

  const mapped: InstructorCourseListItem[] = rows.map((row) => {
    let lessonCount = 0;
    let publishedLessonCount = 0;
    for (const mod of row.modules) {
      lessonCount += mod.lessons.length;
      for (const lesson of mod.lessons) {
        if (lesson.isPublished) publishedLessonCount += 1;
      }
    }

    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      shortDescription: row.shortDescription,
      category: row.category,
      difficulty: row.difficulty,
      estimatedDuration: row.estimatedDuration,
      isPublished: row.isPublished,
      moduleCount: row.modules.length,
      lessonCount,
      publishedLessonCount,
      updatedAt: row.updatedAt,
    };
  });

  return {
    drafts: mapped.filter((c) => !c.isPublished),
    published: mapped.filter((c) => c.isPublished),
  };
}

export async function getInstructorCourseById(
  actorUserId: string,
  courseId: string,
): Promise<InstructorCourseDetail | null> {
  const auth = await verifyAuthorizedInstructorActor(actorUserId);
  if (!auth.ok) return null;

  const id = courseId.trim();
  if (!id) return null;

  const row = await prisma.course.findFirst({
    where: {
      id,
      instructorId: auth.userId,
    },
    select: {
      id: true,
      slug: true,
      title: true,
      shortDescription: true,
      description: true,
      category: true,
      difficulty: true,
      thumbnail: true,
      estimatedDuration: true,
      isPublished: true,
      instructorId: true,
      updatedAt: true,
      modules: {
        orderBy: { position: "asc" },
        select: {
          id: true,
          courseId: true,
          title: true,
          description: true,
          position: true,
          lessons: {
            orderBy: { position: "asc" },
            select: {
              id: true,
              moduleId: true,
              title: true,
              description: true,
              content: true,
              lessonType: true,
              durationMinutes: true,
              position: true,
              isPublished: true,
            },
          },
        },
      },
    },
  });

  if (!row) return null;

  return {
    ...row,
    publishStatus: validateCourseForPublish(row),
  };
}

export async function createCourseForInstructor(
  actorUserId: string,
  input: CreateCourseInput,
): Promise<InstructorActionResult<{ id: string; slug: string }>> {
  const auth = await verifyAuthorizedInstructorActor(actorUserId);
  if (!auth.ok) return { ok: false, error: auth.error };

  const baseSlug = slugifyCourseTitle(input.title);

  const created = await prisma.$transaction(async (tx) => {
    const similar = await tx.course.findMany({
      where: {
        slug: { startsWith: baseSlug },
      },
      select: { slug: true },
    });
    const slug = resolveUniqueCourseSlug(
      input.title,
      new Set(similar.map((item) => item.slug)),
    );

    return tx.course.create({
      data: {
        title: input.title,
        slug,
        shortDescription: input.shortDescription,
        description: input.description,
        category: input.category,
        difficulty: input.difficulty,
        estimatedDuration: input.estimatedDuration,
        thumbnail: input.thumbnail?.trim() ? input.thumbnail.trim() : null,
        instructorId: auth.userId,
        isPublished: false,
      },
      select: { id: true, slug: true },
    });
  });

  return { ok: true, data: created };
}

export async function updateCourseForInstructor(
  actorUserId: string,
  input: UpdateCourseInput,
): Promise<InstructorActionResult<{ id: string; slug: string }>> {
  const auth = await verifyAuthorizedInstructorActor(actorUserId);
  if (!auth.ok) return { ok: false, error: auth.error };

  const existing = await prisma.course.findUnique({
    where: { id: input.courseId },
    select: { id: true, slug: true, instructorId: true, thumbnail: true },
  });

  if (!existing) {
    return { ok: false, error: "Course not found." };
  }
  if (!isAuthorizedCourseOwner(existing.instructorId, auth.userId)) {
    return { ok: false, error: "You do not have permission to edit this course." };
  }

  const nextThumbnail =
    input.thumbnail === undefined
      ? existing.thumbnail
      : input.thumbnail.trim() || null;

  const updated = await prisma.course.update({
    where: { id: existing.id },
    data: {
      title: input.title,
      shortDescription: input.shortDescription,
      description: input.description,
      category: input.category,
      difficulty: input.difficulty,
      estimatedDuration: input.estimatedDuration,
      thumbnail: nextThumbnail,
    },
    select: { id: true, slug: true },
  });

  return { ok: true, data: updated };
}

export async function createModuleForInstructor(
  actorUserId: string,
  input: CreateModuleInput,
): Promise<InstructorActionResult<{ id: string; courseId: string; slug: string }>> {
  const auth = await verifyAuthorizedInstructorActor(actorUserId);
  if (!auth.ok) return { ok: false, error: auth.error };

  const course = await prisma.course.findUnique({
    where: { id: input.courseId },
    select: { id: true, slug: true, instructorId: true },
  });
  if (!course) return { ok: false, error: "Course not found." };
  if (!isAuthorizedCourseOwner(course.instructorId, auth.userId)) {
    return { ok: false, error: "You do not have permission to modify this course." };
  }

  const created = await prisma.$transaction(async (tx) => {
    const agg = await tx.courseModule.aggregate({
      where: { courseId: course.id },
      _max: { position: true },
    });
    const nextPosition = (agg._max.position ?? 0) + 1;

    return tx.courseModule.create({
      data: {
        courseId: course.id,
        title: input.title,
        description: input.description?.trim() ? input.description.trim() : null,
        position: nextPosition,
      },
      select: { id: true, courseId: true },
    });
  });

  return { ok: true, data: { ...created, slug: course.slug } };
}

export async function updateModuleForInstructor(
  actorUserId: string,
  input: UpdateModuleInput,
): Promise<InstructorActionResult<{ id: string; courseId: string; slug: string }>> {
  const auth = await verifyAuthorizedInstructorActor(actorUserId);
  if (!auth.ok) return { ok: false, error: auth.error };

  const existing = await prisma.courseModule.findUnique({
    where: { id: input.moduleId },
    select: {
      id: true,
      courseId: true,
      description: true,
      course: { select: { instructorId: true, slug: true } },
    },
  });
  if (!existing) return { ok: false, error: "Module not found." };
  if (!isAuthorizedCourseOwner(existing.course.instructorId, auth.userId)) {
    return { ok: false, error: "You do not have permission to edit this module." };
  }

  const nextDescription =
    input.description === undefined
      ? existing.description
      : input.description.trim() || null;

  await prisma.courseModule.update({
    where: { id: existing.id },
    data: {
      title: input.title,
      description: nextDescription,
    },
  });

  return {
    ok: true,
    data: { id: existing.id, courseId: existing.courseId, slug: existing.course.slug },
  };
}

export async function deleteModuleForInstructor(
  actorUserId: string,
  moduleId: string,
): Promise<InstructorActionResult<{ courseId: string; slug: string }>> {
  const auth = await verifyAuthorizedInstructorActor(actorUserId);
  if (!auth.ok) return { ok: false, error: auth.error };

  const existing = await prisma.courseModule.findUnique({
    where: { id: moduleId },
    select: {
      id: true,
      courseId: true,
      course: { select: { instructorId: true, slug: true } },
    },
  });
  if (!existing) return { ok: false, error: "Module not found." };
  if (!isAuthorizedCourseOwner(existing.course.instructorId, auth.userId)) {
    return { ok: false, error: "You do not have permission to delete this module." };
  }

  await prisma.$transaction(async (tx) => {
    await tx.courseModule.delete({ where: { id: existing.id } });

    const remaining = await tx.courseModule.findMany({
      where: { courseId: existing.courseId },
      orderBy: { position: "asc" },
      select: { id: true },
    });

    // Two-phase re-index prevents unique (courseId, position) collisions.
    for (let i = 0; i < remaining.length; i += 1) {
      await tx.courseModule.update({
        where: { id: remaining[i].id },
        data: { position: -(i + 1) },
      });
    }
    for (let i = 0; i < remaining.length; i += 1) {
      await tx.courseModule.update({
        where: { id: remaining[i].id },
        data: { position: i + 1 },
      });
    }
  });

  return {
    ok: true,
    data: { courseId: existing.courseId, slug: existing.course.slug },
  };
}

export async function reorderModulesForInstructor(
  actorUserId: string,
  courseId: string,
  orderedModuleIds: readonly string[],
): Promise<InstructorActionResult<{ courseId: string; slug: string }>> {
  const auth = await verifyAuthorizedInstructorActor(actorUserId);
  if (!auth.ok) return { ok: false, error: auth.error };

  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: {
      id: true,
      slug: true,
      instructorId: true,
      modules: { select: { id: true } },
    },
  });
  if (!course) return { ok: false, error: "Course not found." };
  if (!isAuthorizedCourseOwner(course.instructorId, auth.userId)) {
    return { ok: false, error: "You do not have permission to reorder these modules." };
  }

  if (
    !isValidCompletePermutation(
      course.modules.map((m) => m.id),
      orderedModuleIds,
    )
  ) {
    return { ok: false, error: "Invalid module order list. Please refresh and try again." };
  }

  await prisma.$transaction(async (tx) => {
    // Two-phase negative-position shift avoids unique constraint violations.
    for (let i = 0; i < orderedModuleIds.length; i += 1) {
      await tx.courseModule.update({
        where: { id: orderedModuleIds[i] },
        data: { position: -(i + 1) },
      });
    }
    for (let i = 0; i < orderedModuleIds.length; i += 1) {
      await tx.courseModule.update({
        where: { id: orderedModuleIds[i] },
        data: { position: i + 1 },
      });
    }
  });

  return { ok: true, data: { courseId: course.id, slug: course.slug } };
}

export async function createLessonForInstructor(
  actorUserId: string,
  input: CreateLessonInput,
): Promise<InstructorActionResult<{ id: string; courseId: string; slug: string }>> {
  const auth = await verifyAuthorizedInstructorActor(actorUserId);
  if (!auth.ok) return { ok: false, error: auth.error };

  const parentModule = await prisma.courseModule.findUnique({
    where: { id: input.moduleId },
    select: {
      id: true,
      courseId: true,
      course: { select: { instructorId: true, slug: true } },
    },
  });
  if (!parentModule) return { ok: false, error: "Module not found." };
  if (!isAuthorizedCourseOwner(parentModule.course.instructorId, auth.userId)) {
    return { ok: false, error: "You do not have permission to add lessons to this module." };
  }

  const created = await prisma.$transaction(async (tx) => {
    const agg = await tx.lesson.aggregate({
      where: { moduleId: parentModule.id },
      _max: { position: true },
    });
    const nextPosition = (agg._max.position ?? 0) + 1;

    return tx.lesson.create({
      data: {
        moduleId: parentModule.id,
        title: input.title,
        description: input.description?.trim() ? input.description.trim() : null,
        content: input.content?.trim() ? input.content.trim() : null,
        lessonType: input.lessonType,
        durationMinutes: input.durationMinutes,
        position: nextPosition,
        isPublished: input.isPublished ?? false,
      },
      select: { id: true },
    });
  });

  return {
    ok: true,
    data: {
      id: created.id,
      courseId: parentModule.courseId,
      slug: parentModule.course.slug,
    },
  };
}

export async function updateLessonForInstructor(
  actorUserId: string,
  input: UpdateLessonInput,
): Promise<InstructorActionResult<{ id: string; courseId: string; slug: string }>> {
  const auth = await verifyAuthorizedInstructorActor(actorUserId);
  if (!auth.ok) return { ok: false, error: auth.error };

  const existing = await prisma.lesson.findUnique({
    where: { id: input.lessonId },
    select: {
      id: true,
      description: true,
      content: true,
      isPublished: true,
      module: {
        select: {
          courseId: true,
          course: { select: { instructorId: true, slug: true } },
        },
      },
    },
  });
  if (!existing) return { ok: false, error: "Lesson not found." };
  if (!isAuthorizedCourseOwner(existing.module.course.instructorId, auth.userId)) {
    return { ok: false, error: "You do not have permission to edit this lesson." };
  }

  await prisma.lesson.update({
    where: { id: existing.id },
    data: {
      title: input.title,
      description:
        input.description === undefined
          ? existing.description
          : input.description.trim() || null,
      content:
        input.content === undefined
          ? existing.content
          : input.content.trim() || null,
      lessonType: input.lessonType,
      durationMinutes: input.durationMinutes,
      isPublished:
        input.isPublished === undefined
          ? existing.isPublished
          : input.isPublished,
    },
  });

  return {
    ok: true,
    data: {
      id: existing.id,
      courseId: existing.module.courseId,
      slug: existing.module.course.slug,
    },
  };
}

export async function deleteLessonForInstructor(
  actorUserId: string,
  lessonId: string,
): Promise<InstructorActionResult<{ courseId: string; slug: string }>> {
  const auth = await verifyAuthorizedInstructorActor(actorUserId);
  if (!auth.ok) return { ok: false, error: auth.error };

  const existing = await prisma.lesson.findUnique({
    where: { id: lessonId },
    select: {
      id: true,
      moduleId: true,
      module: {
        select: {
          courseId: true,
          course: { select: { instructorId: true, slug: true } },
        },
      },
    },
  });
  if (!existing) return { ok: false, error: "Lesson not found." };
  if (!isAuthorizedCourseOwner(existing.module.course.instructorId, auth.userId)) {
    return { ok: false, error: "You do not have permission to delete this lesson." };
  }

  await prisma.$transaction(async (tx) => {
    await tx.lesson.delete({ where: { id: existing.id } });

    const remaining = await tx.lesson.findMany({
      where: { moduleId: existing.moduleId },
      orderBy: { position: "asc" },
      select: { id: true },
    });

    for (let i = 0; i < remaining.length; i += 1) {
      await tx.lesson.update({
        where: { id: remaining[i].id },
        data: { position: -(i + 1) },
      });
    }
    for (let i = 0; i < remaining.length; i += 1) {
      await tx.lesson.update({
        where: { id: remaining[i].id },
        data: { position: i + 1 },
      });
    }
  });

  return {
    ok: true,
    data: {
      courseId: existing.module.courseId,
      slug: existing.module.course.slug,
    },
  };
}

export async function reorderLessonsForInstructor(
  actorUserId: string,
  moduleId: string,
  orderedLessonIds: readonly string[],
): Promise<InstructorActionResult<{ courseId: string; slug: string }>> {
  const auth = await verifyAuthorizedInstructorActor(actorUserId);
  if (!auth.ok) return { ok: false, error: auth.error };

  const parentModule = await prisma.courseModule.findUnique({
    where: { id: moduleId },
    select: {
      id: true,
      courseId: true,
      course: { select: { instructorId: true, slug: true } },
      lessons: { select: { id: true } },
    },
  });
  if (!parentModule) return { ok: false, error: "Module not found." };
  if (!isAuthorizedCourseOwner(parentModule.course.instructorId, auth.userId)) {
    return { ok: false, error: "You do not have permission to reorder these lessons." };
  }

  if (
    !isValidCompletePermutation(
      parentModule.lessons.map((l) => l.id),
      orderedLessonIds,
    )
  ) {
    return { ok: false, error: "Invalid lesson order list. Please refresh and try again." };
  }

  await prisma.$transaction(async (tx) => {
    for (let i = 0; i < orderedLessonIds.length; i += 1) {
      await tx.lesson.update({
        where: { id: orderedLessonIds[i] },
        data: { position: -(i + 1) },
      });
    }
    for (let i = 0; i < orderedLessonIds.length; i += 1) {
      await tx.lesson.update({
        where: { id: orderedLessonIds[i] },
        data: { position: i + 1 },
      });
    }
  });

  return {
    ok: true,
    data: {
      courseId: parentModule.courseId,
      slug: parentModule.course.slug,
    },
  };
}

export async function publishCourseForInstructor(
  actorUserId: string,
  courseId: string,
): Promise<InstructorActionResult<{ id: string; slug: string; draftLessons: number }>> {
  const auth = await verifyAuthorizedInstructorActor(actorUserId);
  if (!auth.ok) return { ok: false, error: auth.error };

  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: {
      id: true,
      slug: true,
      instructorId: true,
      title: true,
      shortDescription: true,
      description: true,
      modules: {
        select: {
          title: true,
          lessons: {
            select: {
              title: true,
              durationMinutes: true,
              isPublished: true,
            },
          },
        },
      },
    },
  });

  if (!course) return { ok: false, error: "Course not found." };
  if (!isAuthorizedCourseOwner(course.instructorId, auth.userId)) {
    return { ok: false, error: "You do not have permission to publish this course." };
  }

  const check = validateCourseForPublish(course);
  if (!check.ready) {
    return {
      ok: false,
      error: check.errors[0] ?? "Complete the publishing checklist before publishing.",
    };
  }

  // Explicitly ONLY update course.isPublished — never auto-publish draft lessons.
  await prisma.course.update({
    where: { id: course.id },
    data: { isPublished: true },
  });

  return {
    ok: true,
    data: { id: course.id, slug: course.slug, draftLessons: check.draftLessons },
  };
}

export async function unpublishCourseForInstructor(
  actorUserId: string,
  courseId: string,
): Promise<InstructorActionResult<{ id: string; slug: string }>> {
  const auth = await verifyAuthorizedInstructorActor(actorUserId);
  if (!auth.ok) return { ok: false, error: auth.error };

  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: { id: true, slug: true, instructorId: true },
  });

  if (!course) return { ok: false, error: "Course not found." };
  if (!isAuthorizedCourseOwner(course.instructorId, auth.userId)) {
    return { ok: false, error: "You do not have permission to unpublish this course." };
  }

  await prisma.course.update({
    where: { id: course.id },
    data: { isPublished: false },
  });

  return { ok: true, data: { id: course.id, slug: course.slug } };
}

export interface InstructorRecentCourseItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  difficulty: CourseDifficultyDb;
  isPublished: boolean;
  moduleCount: number;
  lessonCount: number;
  publishedLessonCount: number;
  enrollmentCount: number;
  updatedAt: Date;
}

export interface InstructorDashboardData {
  stats: {
    totalCourses: number;
    publishedCourses: number;
    draftCourses: number;
    totalEnrollments: number;
    uniqueStudents: number;
    totalLessons: number;
    publishedLessons: number;
    draftLessons: number;
    completedEnrollments: number;
  };
  recentCourses: InstructorRecentCourseItem[];
}

export {
  computeInstructorCourseAnalytics,
  type InstructorAnalyticsSummary,
  type InstructorCourseAnalyticsRow,
  type RawAnalyticsCourseInput,
};

export interface InstructorRecentEnrollmentItem {
  id: string;
  learnerUsername: string;
  courseId: string;
  courseTitle: string;
  courseSlug: string;
  completedLessons: number;
  totalPublishedLessons: number;
  enrolledAt: Date;
  completedAt: Date | null;
}

export interface InstructorAnalyticsData {
  summary: InstructorAnalyticsSummary;
  courses: InstructorCourseAnalyticsRow[];
  recentEnrollments: InstructorRecentEnrollmentItem[];
}

export async function getInstructorDashboardData(
  actorUserId: string,
): Promise<InstructorDashboardData | null> {
  const auth = await verifyAuthorizedInstructorActor(actorUserId);
  if (!auth.ok) return null;

  const rows = await prisma.course.findMany({
    where: { instructorId: auth.userId },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      slug: true,
      title: true,
      category: true,
      difficulty: true,
      isPublished: true,
      updatedAt: true,
      modules: {
        select: {
          lessons: {
            select: { isPublished: true },
          },
        },
      },
      enrollments: {
        select: {
          userId: true,
          completedAt: true,
        },
      },
    },
  });

  const uniqueStudentIds = new Set<string>();
  let publishedCourses = 0;
  let draftCourses = 0;
  let totalEnrollments = 0;
  let completedEnrollments = 0;
  let totalLessons = 0;
  let publishedLessons = 0;

  const mapped: InstructorRecentCourseItem[] = rows.map((row) => {
    if (row.isPublished) {
      publishedCourses += 1;
    } else {
      draftCourses += 1;
    }

    let courseLessons = 0;
    let coursePublishedLessons = 0;
    for (const mod of row.modules) {
      courseLessons += mod.lessons.length;
      for (const lesson of mod.lessons) {
        if (lesson.isPublished) coursePublishedLessons += 1;
      }
    }

    totalLessons += courseLessons;
    publishedLessons += coursePublishedLessons;

    for (const enrollment of row.enrollments) {
      uniqueStudentIds.add(enrollment.userId);
      totalEnrollments += 1;
      if (enrollment.completedAt) completedEnrollments += 1;
    }

    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      category: row.category,
      difficulty: row.difficulty,
      isPublished: row.isPublished,
      moduleCount: row.modules.length,
      lessonCount: courseLessons,
      publishedLessonCount: coursePublishedLessons,
      enrollmentCount: row.enrollments.length,
      updatedAt: row.updatedAt,
    };
  });

  return {
    stats: {
      totalCourses: rows.length,
      publishedCourses,
      draftCourses,
      totalEnrollments,
      uniqueStudents: uniqueStudentIds.size,
      totalLessons,
      publishedLessons,
      draftLessons: totalLessons - publishedLessons,
      completedEnrollments,
    },
    recentCourses: mapped.slice(0, 5),
  };
}

export async function getInstructorAnalyticsData(
  actorUserId: string,
): Promise<InstructorAnalyticsData | null> {
  const auth = await verifyAuthorizedInstructorActor(actorUserId);
  if (!auth.ok) return null;

  const [courseRows, recentEnrollmentRows] = await Promise.all([
    prisma.course.findMany({
      where: { instructorId: auth.userId },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        slug: true,
        title: true,
        category: true,
        difficulty: true,
        isPublished: true,
        updatedAt: true,
        modules: {
          select: {
            lessons: {
              select: { id: true, isPublished: true },
            },
          },
        },
        enrollments: {
          select: {
            id: true,
            userId: true,
            completedAt: true,
            lessonCompletions: {
              select: { lessonId: true },
            },
          },
        },
      },
    }),
    prisma.enrollment.findMany({
      where: {
        course: { instructorId: auth.userId },
      },
      orderBy: { enrolledAt: "desc" },
      take: 8,
      select: {
        id: true,
        enrolledAt: true,
        completedAt: true,
        user: { select: { username: true } },
        course: {
          select: {
            id: true,
            title: true,
            slug: true,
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
        lessonCompletions: {
          select: { lessonId: true },
        },
      },
    }),
  ]);

  const rawAnalytics: RawAnalyticsCourseInput[] = courseRows.map((row) => {
    const publishedLessonIds: string[] = [];
    let draftLessonCount = 0;

    for (const mod of row.modules) {
      for (const lesson of mod.lessons) {
        if (lesson.isPublished) {
          publishedLessonIds.push(lesson.id);
        } else {
          draftLessonCount += 1;
        }
      }
    }

    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      category: row.category,
      difficulty: row.difficulty,
      isPublished: row.isPublished,
      moduleCount: row.modules.length,
      publishedLessonIds,
      draftLessonCount,
      updatedAt: row.updatedAt,
      enrollments: row.enrollments.map((enrollment) => ({
        id: enrollment.id,
        userId: enrollment.userId,
        completedAt: enrollment.completedAt,
        completedLessonIds: enrollment.lessonCompletions.map((c) => c.lessonId),
      })),
    };
  });

  const { summary, courses } = computeInstructorCourseAnalytics(rawAnalytics);

  const recentEnrollments: InstructorRecentEnrollmentItem[] =
    recentEnrollmentRows.map((row) => {
      const publishedIds = new Set<string>();
      for (const mod of row.course.modules) {
        for (const lesson of mod.lessons) {
          publishedIds.add(lesson.id);
        }
      }
      let completedLessons = 0;
      for (const completion of row.lessonCompletions) {
        if (publishedIds.has(completion.lessonId)) {
          completedLessons += 1;
        }
      }

      return {
        id: row.id,
        learnerUsername: row.user.username,
        courseId: row.course.id,
        courseTitle: row.course.title,
        courseSlug: row.course.slug,
        completedLessons,
        totalPublishedLessons: publishedIds.size,
        enrolledAt: row.enrolledAt,
        completedAt: row.completedAt,
      };
    });

  return {
    summary,
    courses,
    recentEnrollments,
  };
}
