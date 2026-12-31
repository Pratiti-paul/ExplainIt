"use server";

import { revalidatePath } from "next/cache";
import {
  INSTRUCTOR_UNAUTHORIZED_ERROR,
  isAuthorizedInstructor,
} from "@/lib/auth/instructor";
import { getCurrentUser } from "@/lib/auth/session";
import {
  createCourseForInstructor,
  createLessonForInstructor,
  createModuleForInstructor,
  deleteLessonForInstructor,
  deleteModuleForInstructor,
  publishCourseForInstructor,
  reorderLessonsForInstructor,
  reorderModulesForInstructor,
  unpublishCourseForInstructor,
  updateCourseForInstructor,
  updateLessonForInstructor,
  updateModuleForInstructor,
} from "./instructor-service";
import {
  courseIdSchema,
  createCourseSchema,
  createLessonSchema,
  createModuleSchema,
  deleteLessonSchema,
  deleteModuleSchema,
  extractZodFieldErrors,
  reorderLessonsSchema,
  reorderModulesSchema,
  updateCourseSchema,
  updateLessonSchema,
  updateModuleSchema,
  type InstructorActionResult,
} from "./instructor-validation";

function revalidateCoursePaths(courseId?: string, slug?: string) {
  revalidatePath("/instructor/courses");
  if (courseId) revalidatePath(`/instructor/courses/${courseId}`);
  revalidatePath("/courses");
  if (slug) revalidatePath(`/courses/${slug}`);
}

function safeActionError(scope: string, error: unknown): InstructorActionResult<never> {
  console.error(`[${scope}]`, {
    name: error instanceof Error ? error.name : "UnknownError",
  });
  return {
    ok: false,
    error: "Something went wrong while saving your changes. Please try again.",
  };
}

async function requireInstructorActor() {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false as const, error: "Please log in to manage courses." };
  }
  if (!isAuthorizedInstructor(user)) {
    return { ok: false as const, error: INSTRUCTOR_UNAUTHORIZED_ERROR };
  }
  return { ok: true as const, user };
}

export async function createCourseAction(
  rawInput: unknown,
): Promise<InstructorActionResult<{ id: string; slug: string }>> {
  const auth = await requireInstructorActor();
  if (!auth.ok) return { ok: false, error: auth.error };

  const parsed = createCourseSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please review the highlighted fields.",
      fieldErrors: extractZodFieldErrors(parsed.error.issues),
    };
  }

  try {
    const result = await createCourseForInstructor(auth.user.id, parsed.data);
    if (result.ok && result.data) {
      revalidateCoursePaths(result.data.id, result.data.slug);
    }
    return result;
  } catch (error) {
    return safeActionError("create-course-action", error);
  }
}

export async function updateCourseAction(
  rawInput: unknown,
): Promise<InstructorActionResult<{ id: string; slug: string }>> {
  const auth = await requireInstructorActor();
  if (!auth.ok) return { ok: false, error: auth.error };

  const parsed = updateCourseSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please review the highlighted fields.",
      fieldErrors: extractZodFieldErrors(parsed.error.issues),
    };
  }

  try {
    const result = await updateCourseForInstructor(auth.user.id, parsed.data);
    if (result.ok && result.data) {
      revalidateCoursePaths(result.data.id, result.data.slug);
    }
    return result;
  } catch (error) {
    return safeActionError("update-course-action", error);
  }
}

export async function createModuleAction(
  rawInput: unknown,
): Promise<InstructorActionResult<{ id: string; courseId: string; slug: string }>> {
  const auth = await requireInstructorActor();
  if (!auth.ok) return { ok: false, error: auth.error };

  const parsed = createModuleSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid module details.",
      fieldErrors: extractZodFieldErrors(parsed.error.issues),
    };
  }

  try {
    const result = await createModuleForInstructor(auth.user.id, parsed.data);
    if (result.ok && result.data) {
      revalidateCoursePaths(result.data.courseId, result.data.slug);
    }
    return result;
  } catch (error) {
    return safeActionError("create-module-action", error);
  }
}

export async function updateModuleAction(
  rawInput: unknown,
): Promise<InstructorActionResult<{ id: string; courseId: string; slug: string }>> {
  const auth = await requireInstructorActor();
  if (!auth.ok) return { ok: false, error: auth.error };

  const parsed = updateModuleSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid module details.",
      fieldErrors: extractZodFieldErrors(parsed.error.issues),
    };
  }

  try {
    const result = await updateModuleForInstructor(auth.user.id, parsed.data);
    if (result.ok && result.data) {
      revalidateCoursePaths(result.data.courseId, result.data.slug);
    }
    return result;
  } catch (error) {
    return safeActionError("update-module-action", error);
  }
}

export async function deleteModuleAction(
  rawInput: unknown,
): Promise<InstructorActionResult<{ courseId: string; slug: string }>> {
  const auth = await requireInstructorActor();
  if (!auth.ok) return { ok: false, error: auth.error };

  const parsed = deleteModuleSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: "Invalid module ID." };
  }

  try {
    const result = await deleteModuleForInstructor(auth.user.id, parsed.data.moduleId);
    if (result.ok && result.data) {
      revalidateCoursePaths(result.data.courseId, result.data.slug);
    }
    return result;
  } catch (error) {
    return safeActionError("delete-module-action", error);
  }
}

export async function reorderModulesAction(
  rawInput: unknown,
): Promise<InstructorActionResult<{ courseId: string; slug: string }>> {
  const auth = await requireInstructorActor();
  if (!auth.ok) return { ok: false, error: auth.error };

  const parsed = reorderModulesSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: "Invalid module order." };
  }

  try {
    const result = await reorderModulesForInstructor(
      auth.user.id,
      parsed.data.courseId,
      parsed.data.orderedModuleIds,
    );
    if (result.ok && result.data) {
      revalidateCoursePaths(result.data.courseId, result.data.slug);
    }
    return result;
  } catch (error) {
    return safeActionError("reorder-modules-action", error);
  }
}

export async function createLessonAction(
  rawInput: unknown,
): Promise<InstructorActionResult<{ id: string; courseId: string; slug: string }>> {
  const auth = await requireInstructorActor();
  if (!auth.ok) return { ok: false, error: auth.error };

  const parsed = createLessonSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid lesson details.",
      fieldErrors: extractZodFieldErrors(parsed.error.issues),
    };
  }

  try {
    const result = await createLessonForInstructor(auth.user.id, parsed.data);
    if (result.ok && result.data) {
      revalidateCoursePaths(result.data.courseId, result.data.slug);
    }
    return result;
  } catch (error) {
    return safeActionError("create-lesson-action", error);
  }
}

export async function updateLessonAction(
  rawInput: unknown,
): Promise<InstructorActionResult<{ id: string; courseId: string; slug: string }>> {
  const auth = await requireInstructorActor();
  if (!auth.ok) return { ok: false, error: auth.error };

  const parsed = updateLessonSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid lesson details.",
      fieldErrors: extractZodFieldErrors(parsed.error.issues),
    };
  }

  try {
    const result = await updateLessonForInstructor(auth.user.id, parsed.data);
    if (result.ok && result.data) {
      revalidateCoursePaths(result.data.courseId, result.data.slug);
    }
    return result;
  } catch (error) {
    return safeActionError("update-lesson-action", error);
  }
}

export async function deleteLessonAction(
  rawInput: unknown,
): Promise<InstructorActionResult<{ courseId: string; slug: string }>> {
  const auth = await requireInstructorActor();
  if (!auth.ok) return { ok: false, error: auth.error };

  const parsed = deleteLessonSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: "Invalid lesson ID." };
  }

  try {
    const result = await deleteLessonForInstructor(auth.user.id, parsed.data.lessonId);
    if (result.ok && result.data) {
      revalidateCoursePaths(result.data.courseId, result.data.slug);
    }
    return result;
  } catch (error) {
    return safeActionError("delete-lesson-action", error);
  }
}

export async function reorderLessonsAction(
  rawInput: unknown,
): Promise<InstructorActionResult<{ courseId: string; slug: string }>> {
  const auth = await requireInstructorActor();
  if (!auth.ok) return { ok: false, error: auth.error };

  const parsed = reorderLessonsSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: "Invalid lesson order." };
  }

  try {
    const result = await reorderLessonsForInstructor(
      auth.user.id,
      parsed.data.moduleId,
      parsed.data.orderedLessonIds,
    );
    if (result.ok && result.data) {
      revalidateCoursePaths(result.data.courseId, result.data.slug);
    }
    return result;
  } catch (error) {
    return safeActionError("reorder-lessons-action", error);
  }
}

export async function publishCourseAction(
  rawInput: unknown,
): Promise<InstructorActionResult<{ id: string; slug: string; draftLessons: number }>> {
  const auth = await requireInstructorActor();
  if (!auth.ok) return { ok: false, error: auth.error };

  const parsed = courseIdSchema.safeParse(rawInput);
  if (!parsed.success) return { ok: false, error: "Invalid course ID." };

  try {
    const result = await publishCourseForInstructor(auth.user.id, parsed.data.courseId);
    if (result.ok && result.data) {
      revalidateCoursePaths(result.data.id, result.data.slug);
    }
    return result;
  } catch (error) {
    return safeActionError("publish-course-action", error);
  }
}

export async function unpublishCourseAction(
  rawInput: unknown,
): Promise<InstructorActionResult<{ id: string; slug: string }>> {
  const auth = await requireInstructorActor();
  if (!auth.ok) return { ok: false, error: auth.error };

  const parsed = courseIdSchema.safeParse(rawInput);
  if (!parsed.success) return { ok: false, error: "Invalid course ID." };

  try {
    const result = await unpublishCourseForInstructor(auth.user.id, parsed.data.courseId);
    if (result.ok && result.data) {
      revalidateCoursePaths(result.data.id, result.data.slug);
    }
    return result;
  } catch (error) {
    return safeActionError("unpublish-course-action", error);
  }
}
