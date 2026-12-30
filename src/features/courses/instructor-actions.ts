"use server";

import { revalidatePath } from "next/cache";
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

export async function createCourseAction(
  rawInput: unknown,
): Promise<InstructorActionResult<{ id: string; slug: string }>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to create a course." };

  const parsed = createCourseSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please review the highlighted fields.",
      fieldErrors: extractZodFieldErrors(parsed.error.issues),
    };
  }

  try {
    const result = await createCourseForInstructor(user.id, parsed.data);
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
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to edit a course." };

  const parsed = updateCourseSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please review the highlighted fields.",
      fieldErrors: extractZodFieldErrors(parsed.error.issues),
    };
  }

  try {
    const result = await updateCourseForInstructor(user.id, parsed.data);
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
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to manage modules." };

  const parsed = createModuleSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid module details.",
      fieldErrors: extractZodFieldErrors(parsed.error.issues),
    };
  }

  try {
    const result = await createModuleForInstructor(user.id, parsed.data);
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
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to manage modules." };

  const parsed = updateModuleSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid module details.",
      fieldErrors: extractZodFieldErrors(parsed.error.issues),
    };
  }

  try {
    const result = await updateModuleForInstructor(user.id, parsed.data);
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
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to delete a module." };

  const parsed = deleteModuleSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: "Invalid module ID." };
  }

  try {
    const result = await deleteModuleForInstructor(user.id, parsed.data.moduleId);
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
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to reorder modules." };

  const parsed = reorderModulesSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: "Invalid module order." };
  }

  try {
    const result = await reorderModulesForInstructor(
      user.id,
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
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to manage lessons." };

  const parsed = createLessonSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid lesson details.",
      fieldErrors: extractZodFieldErrors(parsed.error.issues),
    };
  }

  try {
    const result = await createLessonForInstructor(user.id, parsed.data);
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
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to manage lessons." };

  const parsed = updateLessonSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid lesson details.",
      fieldErrors: extractZodFieldErrors(parsed.error.issues),
    };
  }

  try {
    const result = await updateLessonForInstructor(user.id, parsed.data);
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
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to delete a lesson." };

  const parsed = deleteLessonSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: "Invalid lesson ID." };
  }

  try {
    const result = await deleteLessonForInstructor(user.id, parsed.data.lessonId);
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
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to reorder lessons." };

  const parsed = reorderLessonsSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: "Invalid lesson order." };
  }

  try {
    const result = await reorderLessonsForInstructor(
      user.id,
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
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to publish a course." };

  const parsed = courseIdSchema.safeParse(rawInput);
  if (!parsed.success) return { ok: false, error: "Invalid course ID." };

  try {
    const result = await publishCourseForInstructor(user.id, parsed.data.courseId);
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
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to unpublish a course." };

  const parsed = courseIdSchema.safeParse(rawInput);
  if (!parsed.success) return { ok: false, error: "Invalid course ID." };

  try {
    const result = await unpublishCourseForInstructor(user.id, parsed.data.courseId);
    if (result.ok && result.data) {
      revalidateCoursePaths(result.data.id, result.data.slug);
    }
    return result;
  } catch (error) {
    return safeActionError("unpublish-course-action", error);
  }
}
