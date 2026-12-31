"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import {
  enrollInCourseForUser,
  setLessonCompletionForUser,
  type EnrollmentActionResult,
} from "./enrollment-service";
import type { CourseProgressSummary } from "./enrollment-utils";

const enrollSchema = z.object({
  courseId: z.string().trim().min(1, "Course ID is required."),
});

const lessonCompletionSchema = z.object({
  lessonId: z.string().trim().min(1, "Lesson ID is required."),
  completed: z.boolean().default(true),
});

export async function enrollInCourseAction(
  rawInput: unknown,
): Promise<
  EnrollmentActionResult<{
    enrollmentId: string;
    slug: string;
    resumeLessonId: string | null;
    alreadyEnrolled: boolean;
  }>
> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "Please log in to enroll in courses." };
  }

  const parsed = enrollSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: "Invalid course ID." };
  }

  try {
    const result = await enrollInCourseForUser(user.id, parsed.data.courseId);
    if (result.ok && result.data) {
      revalidatePath(`/courses/${result.data.slug}`);
      revalidatePath("/my-learning");
      revalidatePath("/dashboard");
    }
    return result;
  } catch (error) {
    console.error("[enroll-course-action]", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return {
      ok: false,
      error: "Unable to complete enrollment right now. Please try again.",
    };
  }
}

export async function setLessonCompletionAction(
  rawInput: unknown,
): Promise<
  EnrollmentActionResult<{
    courseSlug: string;
    lessonId: string;
    completed: boolean;
    progress: CourseProgressSummary;
  }>
> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "Please log in to update lesson progress." };
  }

  const parsed = lessonCompletionSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: "Invalid lesson completion request." };
  }

  try {
    const result = await setLessonCompletionForUser(
      user.id,
      parsed.data.lessonId,
      parsed.data.completed,
    );
    if (result.ok && result.data) {
      revalidatePath(`/courses/${result.data.courseSlug}`);
      revalidatePath(
        `/courses/${result.data.courseSlug}/learn/${result.data.lessonId}`,
      );
      revalidatePath("/my-learning");
      revalidatePath("/dashboard");
    }
    return result;
  } catch (error) {
    console.error("[lesson-completion-action]", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return {
      ok: false,
      error: "Unable to save lesson progress right now. Please try again.",
    };
  }
}
